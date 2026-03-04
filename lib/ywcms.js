
/**
 * YWCMS - You Won't Catch Me Slippin'
 * 
 * Main wrapper for YWCMS security suite.
 * Integrates all security modules into a simple, unified API.
 * 
 * Usage:
 *   const { YWCMS } = require('./lib/ywcms');
 *   const ywcms = new YWCMS(page, context);
 *   await ywcms.enable('high');
 *   await ywcms.humanType('#email', 'user@example.com');
 *   await ywcms.humanClick('button[type="submit"]');
 * 
 * Features:
 * - Human behavior simulation
 * - Session management with cooldowns
 * - Real-time detection monitoring
 * - Security profile switching
 * - Auto-applies all security measures
 * 
 * Created: 2026-02-24 by Echo Stardust
 */

const { Logger } = require('./logger');
const logger = new Logger('ywcms.js');

const { YWCMSBehavior } = require('./ywcms-behavior');
const { YWCMSSession } = require('./ywcms-session');
const { YWCMSMonitor } = require('./ywcms-monitor');
const { YWCMSProfiles } = require('./ywcms-profiles');

class YWCMS {
    constructor(page, context, options = {}) {
        if (!page) {
            throw new Error('YWCMS requires a Playwright page instance');
        }
        if (!context) {
            throw new Error('YWCMS requires a Playwright context instance');
        }
        
        this.page = page;
        this.context = context;
        this.options = options;
        
        // Initialize modules
        this.profiles = new YWCMSProfiles();
        this.behavior = null;
        this.session = null;
        this.monitor = null;
        
        // State
        this.enabled = false;
        this.currentProfile = null;
        this.currentDomain = null;
        
        logger.log('[YWCMS] 🛡️  YWCMS Security Suite initialized');
    }

    // ========================================
    // MAIN API
    // ========================================

    /**
     * Enable YWCMS with specified security profile
     */
    async enable(profileName = 'medium', startMonitoring = true) {
        logger.log(`[YWCMS] 🚀 Enabling YWCMS with profile: ${profileName}`);
        
        try {
            // Load and set profile
            const profile = this.profiles.setActiveProfile(profileName);
            this.currentProfile = profile;
            
            // Initialize modules with profile settings
            this.behavior = new YWCMSBehavior(this.page, profile.behavior);
            this.session = new YWCMSSession(this.context, profile.session);
            this.monitor = new YWCMSMonitor(this.page, profile.monitoring);
            
            // Load saved session data
            await this.session.loadSession();
            
            // Start monitoring
            if (startMonitoring) {
                await this.monitor.startMonitoring();
            }
            
            this.enabled = true;
            
            logger.log('[YWCMS] ✅ YWCMS enabled successfully');
            logger.log(`  Profile: ${profile.name}`);
            logger.log(`  Max actions/session: ${profile.session.maxActionsPerSession}`);
            logger.log(`  Domain cooldown: ${profile.session.domainCooldownMs / 1000}s`);
            
            return {
                success: true,
                profile: profile.name,
                settings: profile
            };
            
        } catch (error) {
            logger.error(`[YWCMS] ❌ Failed to enable YWCMS: ${error.message}`);
            throw error;
        }
    }

    /**
     * Disable YWCMS
     */
    async disable() {
        logger.log('[YWCMS] Disabling YWCMS...');
        
        // End session if active
        if (this.session && this.session.isSessionActive()) {
            await this.session.endSession();
        }
        
        // Stop monitoring
        if (this.monitor && this.monitor.monitoringActive) {
            this.monitor.stopMonitoring();
        }
        
        this.enabled = false;
        logger.log('[YWCMS] ✓ YWCMS disabled');
    }

    /**
     * Switch to different security profile
     */
    async switchProfile(profileName) {
        logger.log(`[YWCMS] Switching profile to: ${profileName}`);
        
        const wasEnabled = this.enabled;
        
        if (wasEnabled) {
            await this.disable();
        }
        
        await this.enable(profileName, wasEnabled);
        
        logger.log('[YWCMS] ✓ Profile switched');
    }

    // ========================================
    // NAVIGATION WITH SESSION MANAGEMENT
    // ========================================

    /**
     * Navigate to URL with full YWCMS protection
     */
    async goto(url, options = {}) {
        this.ensureEnabled();
        
        const domain = new URL(url).hostname;
        logger.log(`[YWCMS] 🌐 Navigating to: ${url}`);
        
        // Apply delays before navigation
        await this.applyDelay('beforeNavigation');
        
        // Check if we need to start a new session
        if (!this.session.isSessionActive() || this.currentDomain !== domain) {
            // Check domain-specific profile
            const domainProfile = this.profiles.getProfileForDomain(domain);
            if (domainProfile.name !== this.currentProfile.name) {
                logger.log(`[YWCMS] Using domain-specific profile: ${domainProfile.name}`);
                await this.switchProfile(domainProfile.name);
            }
            
            // Start session for domain
            try {
                await this.session.startSession(domain);
                this.currentDomain = domain;
            } catch (error) {
                // Cooldown error
                logger.error(`[YWCMS] ⚠️  ${error.message}`);
                throw error;
            }
        }
        
        // Navigate
        await this.page.goto(url, { waitUntil: 'networkidle', ...options });
        
        // Record action
        await this.session.recordAction('navigation', { url });
        
        // Apply delays after navigation
        await this.applyDelay('afterNavigation');
        
        // Perform micro-actions (reading, scrolling)
        await this.behavior.performMicroActions();
        
        logger.log('[YWCMS] ✓ Navigation complete');
        
        return this.page;
    }

    // ========================================
    // HUMAN-LIKE INTERACTIONS
    // ========================================

    /**
     * Human-like typing with full YWCMS features
     */
    async humanType(selector, text, options = {}) {
        this.ensureEnabled();
        
        logger.log(`[YWCMS] ⌨️  Typing into: ${selector}`);
        
        await this.applyDelay('beforeAction');
        
        // Use behavior module for human typing
        await this.behavior.humanType(selector, text);
        
        // Record action
        const result = await this.session.recordAction('type', { selector, length: text.length });
        
        await this.applyDelay('afterAction');
        
        // Check if session ended or fingerprint rotation needed
        await this.handleSessionResult(result);
        
        return this.page;
    }

    /**
     * Human-like click with natural mouse movement
     */
    async humanClick(selector, options = {}) {
        this.ensureEnabled();
        
        logger.log(`[YWCMS] 🖱️  Clicking: ${selector}`);
        
        await this.applyDelay('beforeAction');
        
        // Natural mouse movement
        await this.behavior.moveMouseNaturally(selector);
        await this.randomDelay(200, 500);
        
        // Click
        await this.page.click(selector, options);
        
        // Record action
        const result = await this.session.recordAction('click', { selector });
        
        await this.applyDelay('afterAction');
        
        // Random micro-action after click
        if (Math.random() < 0.3) {
            await this.behavior.performMicroActions();
        }
        
        await this.handleSessionResult(result);
        
        return this.page;
    }

    /**
     * Simulate reading page content
     */
    async simulateReading(selector = 'body') {
        this.ensureEnabled();
        
        logger.log('[YWCMS] 📖 Simulating reading...');
        
        await this.behavior.simulateReading(selector);
        
        await this.session.recordAction('reading', { selector });
        
        return this.page;
    }

    /**
     * Random scroll action
     */
    async randomScroll() {
        this.ensureEnabled();
        
        await this.behavior.microAction_scroll();
        await this.session.recordAction('scroll');
        
        return this.page;
    }

    // ========================================
    // MONITORING & DETECTION
    // ========================================

    /**
     * Check for CAPTCHA
     */
    async detectCaptcha() {
        this.ensureEnabled();
        
        const captcha = await this.monitor.detectCaptcha();
        
        if (captcha.detected) {
            logger.log(`[YWCMS] 🚨 CAPTCHA detected: ${captcha.type}`);
        }
        
        return captcha;
    }

    /**
     * Get current threat level
     */
    getThreatLevel() {
        this.ensureEnabled();
        return this.monitor.getThreatLevel();
    }

    /**
     * Get detection summary
     */
    getDetectionSummary() {
        this.ensureEnabled();
        return this.monitor.getDetectionSummary();
    }

    /**
     * Print full detection report
     */
    printDetectionReport() {
        this.ensureEnabled();
        return this.monitor.printDetectionReport();
    }

    // ========================================
    // SESSION MANAGEMENT
    // ========================================

    /**
     * Get current session info
     */
    getSessionInfo() {
        this.ensureEnabled();
        return this.session.getSessionStats();
    }

    /**
     * Print session report
     */
    printSessionReport() {
        this.ensureEnabled();
        return this.session.getSessionReport();
    }

    /**
     * End current session manually
     */
    async endSession() {
        this.ensureEnabled();
        await this.session.endSession();
        this.currentDomain = null;
    }

    /**
     * Clear domain cooldown (use with caution!)
     */
    clearCooldown(domain) {
        this.ensureEnabled();
        this.session.clearCooldown(domain);
    }

    // ========================================
    // PROFILE MANAGEMENT
    // ========================================

    /**
     * List available profiles
     */
    listProfiles() {
        return this.profiles.listProfiles();
    }

    /**
     * Set domain-specific profile
     */
    setDomainProfile(domain, profileName) {
        this.profiles.setDomainProfile(domain, profileName);
    }

    /**
     * Get profile recommendation for domain
     */
    recommendProfile(domain) {
        return this.profiles.recommendProfile(domain);
    }

    /**
     * Compare two profiles
     */
    compareProfiles(profile1, profile2) {
        return this.profiles.compareProfiles(profile1, profile2);
    }

    // ========================================
    // UTILITIES & HELPERS
    // ========================================

    /**
     * Apply profile-based delay
     */
    async applyDelay(delayType) {
        if (!this.currentProfile || !this.currentProfile.delays) {
            return;
        }
        
        const delay = this.currentProfile.delays[delayType];
        if (delay) {
            await this.page.waitForTimeout(delay);
        }
    }

    /**
     * Random delay with profile variance
     */
    async randomDelay(min, max) {
        const delay = Math.floor(Math.random() * (max - min + 1)) + min;
        await this.page.waitForTimeout(delay);
    }

    /**
     * Handle session result (check for session end, fingerprint rotation)
     */
    async handleSessionResult(result) {
        if (!result) return;
        
        if (result.sessionEnded) {
            logger.log(`[YWCMS] ⚠️  Session ended: ${result.reason}`);
            logger.log('[YWCMS] Starting cooldown period...');
            this.currentDomain = null;
        }
        
        if (result.fingerprintRotationNeeded) {
            logger.log('[YWCMS] 🔄 Fingerprint rotation recommended');
            await this.session.rotateFingerprint();
            // Note: Actual fingerprint rotation would require restarting context
            // This is a placeholder for future implementation
        }
    }

    /**
     * Ensure YWCMS is enabled
     */
    ensureEnabled() {
        if (!this.enabled) {
            throw new Error('YWCMS is not enabled. Call ywcms.enable(profileName) first.');
        }
    }

    /**
     * Get current YWCMS status
     */
    getStatus() {
        return {
            enabled: this.enabled,
            profile: this.currentProfile ? this.currentProfile.name : null,
            domain: this.currentDomain,
            sessionActive: this.session ? this.session.isSessionActive() : false,
            monitoringActive: this.monitor ? this.monitor.monitoringActive : false,
            threatLevel: this.enabled ? this.getThreatLevel() : null
        };
    }

    /**
     * Print full YWCMS status report
     */
    printStatus() {
        const status = this.getStatus();
        
        logger.log('\n═══════════════════════════════════════════');
        logger.log('          YWCMS STATUS REPORT');
        logger.log('═══════════════════════════════════════════');
        
        logger.log(`\n🛡️  Status: ${status.enabled ? '✅ ENABLED' : '❌ DISABLED'}`);
        
        if (status.enabled) {
            logger.log(`📋 Profile: ${status.profile}`);
            logger.log(`🌐 Domain: ${status.domain || 'None'}`);
            logger.log(`📊 Session Active: ${status.sessionActive ? 'Yes' : 'No'}`);
            logger.log(`🔍 Monitoring: ${status.monitoringActive ? 'Active' : 'Inactive'}`);
            
            if (status.threatLevel) {
                const emoji = ['🟢', '🟡', '🟠', '🔴', '🔴', '⚠️'][status.threatLevel.level];
                logger.log(`\n${emoji} Threat Level: ${status.threatLevel.description}`);
                logger.log(`   Recent Events: ${status.threatLevel.recentEvents}`);
            }
        }
        
        logger.log('═══════════════════════════════════════════\n');
        
        return status;
    }

    // ========================================
    // QUICK ACCESS TO UNDERLYING MODULES
    // ========================================

    /**
     * Direct access to behavior module
     */
    getBehavior() {
        this.ensureEnabled();
        return this.behavior;
    }

    /**
     * Direct access to session module
     */
    getSession() {
        this.ensureEnabled();
        return this.session;
    }

    /**
     * Direct access to monitor module
     */
    getMonitor() {
        this.ensureEnabled();
        return this.monitor;
    }

    /**
     * Direct access to profiles module
     */
    getProfiles() {
        return this.profiles;
    }
}

// ========================================
// CONVENIENCE EXPORTS
// ========================================

/**
 * Quick setup helper
 */
async function setupYWCMS(page, context, profile = 'medium') {
    const ywcms = new YWCMS(page, context);
    await ywcms.enable(profile);
    return ywcms;
}

module.exports = { 
    YWCMS,
    setupYWCMS,
    // Also export individual modules for advanced use
    YWCMSBehavior,
    YWCMSSession,
    YWCMSMonitor,
    YWCMSProfiles
};
