
/**
 * YWCMS Session Manager
 * 
 * Intelligent session tracking and management:
 * - Track session duration per domain
 * - Enforce cooldown periods between visits
 * - Auto-rotate fingerprints after X actions
 * - Cookie/cache cleanup scheduling
 * - Session history and analytics
 * 
 * Part of: You Won't Catch Me Slippin' (YWCMS) Security Suite
 * Created: 2026-02-24
 */

const { Logger } = require('./logger');
const logger = new Logger('ywcms-session.js');

const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

class YWCMSSession {
    constructor(context, options = {}) {
        this.context = context;
        this.options = {
            // Session limits
            maxActionsPerSession: 50,
            maxSessionDurationMs: 30 * 60 * 1000, // 30 minutes
            
            // Cooldown periods
            domainCooldownMs: 5 * 60 * 1000, // 5 minutes between visits
            fingerprintRotationActions: 20,
            
            // Storage
            sessionStorePath: path.join(__dirname, '../.ywcms-sessions.json'),
            
            // Auto-cleanup
            autoCleanupEnabled: true,
            cleanupAfterActions: 30,
            
            ...options
        };
        
        this.currentSession = {
            id: this.generateSessionId(),
            domain: null,
            startTime: null,
            actionCount: 0,
            lastActionTime: null,
            fingerprint: null
        };
        
        this.sessionHistory = [];
        this.domainCooldowns = new Map();
    }

    // ========================================
    // SESSION LIFECYCLE
    // ========================================

    /**
     * Start new session for domain
     */
    async startSession(domain) {
        logger.log(`[YWCMS Session] Starting session for: ${domain}`);
        
        // Check cooldown
        if (await this.isInCooldown(domain)) {
            const remainingMs = this.getRemainingCooldown(domain);
            logger.log(`[YWCMS Session] ⚠️  Domain in cooldown: ${Math.round(remainingMs / 1000)}s remaining`);
            throw new Error(`Domain ${domain} is in cooldown period. Wait ${Math.round(remainingMs / 1000)}s`);
        }
        
        // Initialize session
        this.currentSession = {
            id: this.generateSessionId(),
            domain: domain,
            startTime: Date.now(),
            actionCount: 0,
            lastActionTime: Date.now(),
            fingerprint: this.generateFingerprint(),
            actions: []
        };
        
        await this.saveSession();
        logger.log(`[YWCMS Session] ✓ Session started: ${this.currentSession.id}`);
        
        return this.currentSession;
    }

    /**
     * End current session
     */
    async endSession() {
        if (!this.currentSession.startTime) {
            logger.log('[YWCMS Session] No active session to end');
            return;
        }
        
        const duration = Date.now() - this.currentSession.startTime;
        logger.log(`[YWCMS Session] Ending session ${this.currentSession.id}`);
        logger.log(`  - Duration: ${Math.round(duration / 1000)}s`);
        logger.log(`  - Actions: ${this.currentSession.actionCount}`);
        
        // Set cooldown for domain
        this.domainCooldowns.set(this.currentSession.domain, Date.now());
        
        // Archive session
        this.sessionHistory.push({
            ...this.currentSession,
            endTime: Date.now(),
            duration: duration
        });
        
        // Auto-cleanup if enabled
        if (this.options.autoCleanupEnabled) {
            await this.performCleanup();
        }
        
        await this.saveSession();
        
        // Reset current session
        this.currentSession = {
            id: null,
            domain: null,
            startTime: null,
            actionCount: 0,
            lastActionTime: null,
            fingerprint: null
        };
    }

    /**
     * Record action in current session
     */
    async recordAction(actionType, details = {}) {
        if (!this.currentSession.startTime) {
            logger.log('[YWCMS Session] No active session for action recording');
            return;
        }
        
        this.currentSession.actionCount++;
        this.currentSession.lastActionTime = Date.now();
        this.currentSession.actions.push({
            type: actionType,
            timestamp: Date.now(),
            ...details
        });
        
        // Check if limits exceeded
        if (this.currentSession.actionCount >= this.options.maxActionsPerSession) {
            logger.log('[YWCMS Session] ⚠️  Max actions reached, ending session');
            await this.endSession();
            return { sessionEnded: true, reason: 'max_actions' };
        }
        
        const duration = Date.now() - this.currentSession.startTime;
        if (duration >= this.options.maxSessionDurationMs) {
            logger.log('[YWCMS Session] ⚠️  Max duration reached, ending session');
            await this.endSession();
            return { sessionEnded: true, reason: 'max_duration' };
        }
        
        // Check if fingerprint rotation needed
        if (this.currentSession.actionCount % this.options.fingerprintRotationActions === 0) {
            logger.log('[YWCMS Session] 🔄 Fingerprint rotation triggered');
            return { fingerprintRotationNeeded: true };
        }
        
        return { sessionEnded: false };
    }

    // ========================================
    // COOLDOWN MANAGEMENT
    // ========================================

    /**
     * Check if domain is in cooldown
     */
    async isInCooldown(domain) {
        const lastVisit = this.domainCooldowns.get(domain);
        if (!lastVisit) return false;
        
        const elapsed = Date.now() - lastVisit;
        return elapsed < this.options.domainCooldownMs;
    }

    /**
     * Get remaining cooldown time in ms
     */
    getRemainingCooldown(domain) {
        const lastVisit = this.domainCooldowns.get(domain);
        if (!lastVisit) return 0;
        
        const elapsed = Date.now() - lastVisit;
        const remaining = this.options.domainCooldownMs - elapsed;
        return Math.max(0, remaining);
    }

    /**
     * Clear cooldown for domain (use sparingly!)
     */
    clearCooldown(domain) {
        logger.log(`[YWCMS Session] Clearing cooldown for: ${domain}`);
        this.domainCooldowns.delete(domain);
    }

    /**
     * Get all domains in cooldown
     */
    getActiveCooldowns() {
        const cooldowns = [];
        for (const [domain, lastVisit] of this.domainCooldowns.entries()) {
            const remaining = this.getRemainingCooldown(domain);
            if (remaining > 0) {
                cooldowns.push({
                    domain,
                    remainingMs: remaining,
                    remainingSec: Math.round(remaining / 1000)
                });
            }
        }
        return cooldowns;
    }

    // ========================================
    // FINGERPRINT ROTATION
    // ========================================

    /**
     * Generate new fingerprint ID
     */
    generateFingerprint() {
        return crypto.randomBytes(8).toString('hex');
    }

    /**
     * Rotate fingerprint (triggers context reset)
     */
    async rotateFingerprint() {
        const oldFingerprint = this.currentSession.fingerprint;
        this.currentSession.fingerprint = this.generateFingerprint();
        
        logger.log(`[YWCMS Session] Fingerprint rotated: ${oldFingerprint} → ${this.currentSession.fingerprint}`);
        
        // Note: Actual fingerprint rotation (user agent, viewport, etc.)
        // should be handled by the main YWCMS wrapper
        return this.currentSession.fingerprint;
    }

    // ========================================
    // CLEANUP MANAGEMENT
    // ========================================

    /**
     * Perform cleanup (cookies, cache, etc.)
     */
    async performCleanup() {
        logger.log('[YWCMS Session] 🧹 Performing cleanup...');
        
        try {
            // Clear cookies
            await this.context.clearCookies();
            logger.log('  ✓ Cookies cleared');
            
            // Clear localStorage and sessionStorage
            const pages = this.context.pages();
            for (const page of pages) {
                await page.evaluate(() => {
                    localStorage.clear();
                    sessionStorage.clear();
                });
            }
            logger.log('  ✓ Storage cleared');
            
            return true;
        } catch (error) {
            logger.log(`[YWCMS Session] Cleanup failed: ${error.message}`);
            return false;
        }
    }

    /**
     * Schedule periodic cleanup
     */
    scheduleCleanup(intervalMs = 60 * 1000) {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
        }
        
        this.cleanupInterval = setInterval(async () => {
            if (this.currentSession.startTime) {
                const actionsSinceCleanup = this.currentSession.actionCount % this.options.cleanupAfterActions;
                if (actionsSinceCleanup === 0 && this.currentSession.actionCount > 0) {
                    await this.performCleanup();
                }
            }
        }, intervalMs);
        
        logger.log(`[YWCMS Session] Cleanup scheduled every ${intervalMs / 1000}s`);
    }

    /**
     * Stop scheduled cleanup
     */
    stopScheduledCleanup() {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
            this.cleanupInterval = null;
            logger.log('[YWCMS Session] Scheduled cleanup stopped');
        }
    }

    // ========================================
    // SESSION PERSISTENCE
    // ========================================

    /**
     * Save session data to disk
     */
    async saveSession() {
        try {
            const data = {
                currentSession: this.currentSession,
                sessionHistory: this.sessionHistory.slice(-50), // Keep last 50 sessions
                domainCooldowns: Array.from(this.domainCooldowns.entries()),
                savedAt: Date.now()
            };
            
            await fs.writeFile(
                this.options.sessionStorePath,
                JSON.stringify(data, null, 2)
            );
        } catch (error) {
            logger.log(`[YWCMS Session] Failed to save session: ${error.message}`);
        }
    }

    /**
     * Load session data from disk
     */
    async loadSession() {
        try {
            const fileExists = await fs.access(this.options.sessionStorePath)
                .then(() => true)
                .catch(() => false);
            
            if (!fileExists) {
                logger.log('[YWCMS Session] No saved session found');
                return;
            }
            
            const data = JSON.parse(await fs.readFile(this.options.sessionStorePath, 'utf8'));
            
            this.sessionHistory = data.sessionHistory || [];
            this.domainCooldowns = new Map(data.domainCooldowns || []);
            
            logger.log('[YWCMS Session] ✓ Session data loaded');
            logger.log(`  - History: ${this.sessionHistory.length} sessions`);
            logger.log(`  - Active cooldowns: ${this.getActiveCooldowns().length}`);
            
        } catch (error) {
            logger.log(`[YWCMS Session] Failed to load session: ${error.message}`);
        }
    }

    // ========================================
    // ANALYTICS & REPORTING
    // ========================================

    /**
     * Get session statistics
     */
    getSessionStats() {
        return {
            current: {
                id: this.currentSession.id,
                domain: this.currentSession.domain,
                actions: this.currentSession.actionCount,
                duration: this.currentSession.startTime 
                    ? Date.now() - this.currentSession.startTime 
                    : 0,
                fingerprint: this.currentSession.fingerprint
            },
            history: {
                totalSessions: this.sessionHistory.length,
                averageActions: this.sessionHistory.length > 0
                    ? Math.round(
                        this.sessionHistory.reduce((sum, s) => sum + s.actionCount, 0) / 
                        this.sessionHistory.length
                    )
                    : 0,
                averageDuration: this.sessionHistory.length > 0
                    ? Math.round(
                        this.sessionHistory.reduce((sum, s) => sum + (s.duration || 0), 0) / 
                        this.sessionHistory.length / 1000
                    )
                    : 0
            },
            cooldowns: this.getActiveCooldowns()
        };
    }

    /**
     * Get session report
     */
    getSessionReport() {
        const stats = this.getSessionStats();
        
        logger.log('\n═══════════════════════════════════════════');
        logger.log('          YWCMS SESSION REPORT');
        logger.log('═══════════════════════════════════════════');
        
        if (stats.current.id) {
            logger.log('\n📊 CURRENT SESSION:');
            logger.log(`  ID: ${stats.current.id}`);
            logger.log(`  Domain: ${stats.current.domain}`);
            logger.log(`  Actions: ${stats.current.actions}`);
            logger.log(`  Duration: ${Math.round(stats.current.duration / 1000)}s`);
            logger.log(`  Fingerprint: ${stats.current.fingerprint}`);
        } else {
            logger.log('\n📊 No active session');
        }
        
        logger.log('\n📈 HISTORY:');
        logger.log(`  Total Sessions: ${stats.history.totalSessions}`);
        logger.log(`  Avg Actions/Session: ${stats.history.averageActions}`);
        logger.log(`  Avg Duration: ${stats.history.averageDuration}s`);
        
        if (stats.cooldowns.length > 0) {
            logger.log('\n⏳ ACTIVE COOLDOWNS:');
            for (const cooldown of stats.cooldowns) {
                logger.log(`  ${cooldown.domain}: ${cooldown.remainingSec}s remaining`);
            }
        }
        
        logger.log('═══════════════════════════════════════════\n');
        
        return stats;
    }

    // ========================================
    // UTILITIES
    // ========================================

    /**
     * Generate unique session ID
     */
    generateSessionId() {
        return `ywcms_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    }

    /**
     * Get current session info
     */
    getCurrentSession() {
        return { ...this.currentSession };
    }

    /**
     * Check if session is active
     */
    isSessionActive() {
        return this.currentSession.startTime !== null;
    }
}

module.exports = { YWCMSSession };
