
/**
 * YWCMS Security Profiles
 * 
 * Pre-configured security settings for different scenarios:
 * - Paranoid: Maximum security, slowest but most human-like
 * - High: Strong security with good performance balance
 * - Medium: Balanced security for general use
 * - Low: Minimal overhead, light protection
 * - Per-domain overrides
 * - Custom profile creation
 * 
 * Part of: You Won't Catch Me Slippin' (YWCMS) Security Suite
 * Created: 2026-02-24
 */

const { Logger } = require('./logger');
const logger = new Logger('ywcms-profiles.js');

class YWCMSProfiles {
    constructor() {
        this.profiles = this.initializeProfiles();
        this.activeProfile = null;
        this.domainOverrides = new Map();
    }

    // ========================================
    // PROFILE DEFINITIONS
    // ========================================

    /**
     * Initialize all security profiles
     */
    initializeProfiles() {
        return {
            paranoid: {
                name: 'paranoid',
                description: 'Maximum security - Slowest but most human-like',
                
                // Behavior settings
                behavior: {
                    typingSpeedMin: 100,
                    typingSpeedMax: 300,
                    typoChance: 0.05, // 5% typo rate
                    mouseCurvePoints: 15,
                    scrollProbability: 0.5,
                    highlightProbability: 0.3,
                    randomPauseProbability: 0.4,
                    wordsPerMinute: 200
                },
                
                // Session settings
                session: {
                    maxActionsPerSession: 20,
                    maxSessionDurationMs: 15 * 60 * 1000, // 15 minutes
                    domainCooldownMs: 10 * 60 * 1000, // 10 minutes
                    fingerprintRotationActions: 10,
                    autoCleanupEnabled: true,
                    cleanupAfterActions: 15
                },
                
                // Monitoring settings
                monitoring: {
                    continuousMonitoring: true,
                    monitoringIntervalMs: 3000,
                    captchaAutoAlert: true,
                    verboseLogging: true
                },
                
                // Additional delays
                delays: {
                    beforeNavigation: 2000,
                    afterNavigation: 3000,
                    beforeAction: 1000,
                    afterAction: 1500,
                    randomDelayMin: 500,
                    randomDelayMax: 2000
                }
            },
            
            high: {
                name: 'high',
                description: 'Strong security - Good balance of safety and speed',
                
                behavior: {
                    typingSpeedMin: 80,
                    typingSpeedMax: 200,
                    typoChance: 0.03,
                    mouseCurvePoints: 12,
                    scrollProbability: 0.4,
                    highlightProbability: 0.2,
                    randomPauseProbability: 0.3,
                    wordsPerMinute: 250
                },
                
                session: {
                    maxActionsPerSession: 35,
                    maxSessionDurationMs: 20 * 60 * 1000,
                    domainCooldownMs: 5 * 60 * 1000,
                    fingerprintRotationActions: 15,
                    autoCleanupEnabled: true,
                    cleanupAfterActions: 20
                },
                
                monitoring: {
                    continuousMonitoring: true,
                    monitoringIntervalMs: 5000,
                    captchaAutoAlert: true,
                    verboseLogging: false
                },
                
                delays: {
                    beforeNavigation: 1000,
                    afterNavigation: 2000,
                    beforeAction: 500,
                    afterAction: 1000,
                    randomDelayMin: 300,
                    randomDelayMax: 1000
                }
            },
            
            medium: {
                name: 'medium',
                description: 'Balanced security - Good for general use',
                
                behavior: {
                    typingSpeedMin: 60,
                    typingSpeedMax: 150,
                    typoChance: 0.02,
                    mouseCurvePoints: 10,
                    scrollProbability: 0.3,
                    highlightProbability: 0.15,
                    randomPauseProbability: 0.2,
                    wordsPerMinute: 300
                },
                
                session: {
                    maxActionsPerSession: 50,
                    maxSessionDurationMs: 30 * 60 * 1000,
                    domainCooldownMs: 3 * 60 * 1000,
                    fingerprintRotationActions: 20,
                    autoCleanupEnabled: true,
                    cleanupAfterActions: 30
                },
                
                monitoring: {
                    continuousMonitoring: true,
                    monitoringIntervalMs: 7000,
                    captchaAutoAlert: true,
                    verboseLogging: false
                },
                
                delays: {
                    beforeNavigation: 500,
                    afterNavigation: 1000,
                    beforeAction: 300,
                    afterAction: 500,
                    randomDelayMin: 200,
                    randomDelayMax: 700
                }
            },
            
            low: {
                name: 'low',
                description: 'Light security - Faster with minimal overhead',
                
                behavior: {
                    typingSpeedMin: 50,
                    typingSpeedMax: 120,
                    typoChance: 0.01,
                    mouseCurvePoints: 8,
                    scrollProbability: 0.2,
                    highlightProbability: 0.1,
                    randomPauseProbability: 0.1,
                    wordsPerMinute: 350
                },
                
                session: {
                    maxActionsPerSession: 100,
                    maxSessionDurationMs: 60 * 60 * 1000,
                    domainCooldownMs: 1 * 60 * 1000,
                    fingerprintRotationActions: 30,
                    autoCleanupEnabled: true,
                    cleanupAfterActions: 50
                },
                
                monitoring: {
                    continuousMonitoring: true,
                    monitoringIntervalMs: 10000,
                    captchaAutoAlert: true,
                    verboseLogging: false
                },
                
                delays: {
                    beforeNavigation: 300,
                    afterNavigation: 500,
                    beforeAction: 200,
                    afterAction: 300,
                    randomDelayMin: 100,
                    randomDelayMax: 400
                }
            },
            
            stealth: {
                name: 'stealth',
                description: 'Advanced evasion - For heavily protected sites',
                
                behavior: {
                    typingSpeedMin: 120,
                    typingSpeedMax: 350,
                    typoChance: 0.07, // More typos = more human
                    mouseCurvePoints: 18,
                    scrollProbability: 0.6,
                    highlightProbability: 0.4,
                    randomPauseProbability: 0.5,
                    wordsPerMinute: 180
                },
                
                session: {
                    maxActionsPerSession: 15,
                    maxSessionDurationMs: 10 * 60 * 1000,
                    domainCooldownMs: 15 * 60 * 1000,
                    fingerprintRotationActions: 8,
                    autoCleanupEnabled: true,
                    cleanupAfterActions: 10
                },
                
                monitoring: {
                    continuousMonitoring: true,
                    monitoringIntervalMs: 2000,
                    captchaAutoAlert: true,
                    verboseLogging: true
                },
                
                delays: {
                    beforeNavigation: 3000,
                    afterNavigation: 4000,
                    beforeAction: 1500,
                    afterAction: 2000,
                    randomDelayMin: 1000,
                    randomDelayMax: 3000
                }
            }
        };
    }

    // ========================================
    // PROFILE MANAGEMENT
    // ========================================

    /**
     * Get profile configuration
     */
    getProfile(profileName) {
        const profile = this.profiles[profileName];
        if (!profile) {
            throw new Error(`Unknown profile: ${profileName}. Available: ${Object.keys(this.profiles).join(', ')}`);
        }
        return JSON.parse(JSON.stringify(profile)); // Deep clone
    }

    /**
     * Set active profile
     */
    setActiveProfile(profileName) {
        const profile = this.getProfile(profileName);
        this.activeProfile = profile.name;
        logger.log(`[YWCMS Profiles] ✓ Active profile: ${profile.name} - ${profile.description}`);
        return profile;
    }

    /**
     * Get currently active profile
     */
    getActiveProfile() {
        if (!this.activeProfile) {
            return this.getProfile('medium'); // Default to medium
        }
        return this.getProfile(this.activeProfile);
    }

    /**
     * List all available profiles
     */
    listProfiles() {
        logger.log('\n═══════════════════════════════════════════');
        logger.log('      YWCMS SECURITY PROFILES');
        logger.log('═══════════════════════════════════════════\n');
        
        for (const [name, profile] of Object.entries(this.profiles)) {
            const active = name === this.activeProfile ? '✓' : ' ';
            logger.log(`[${active}] ${name.toUpperCase()}`);
            logger.log(`    ${profile.description}`);
            logger.log(`    Actions/session: ${profile.session.maxActionsPerSession}`);
            logger.log(`    Cooldown: ${profile.session.domainCooldownMs / 1000}s`);
            logger.log('');
        }
        
        logger.log('═══════════════════════════════════════════\n');
        
        return Object.keys(this.profiles);
    }

    // ========================================
    // DOMAIN-SPECIFIC OVERRIDES
    // ========================================

    /**
     * Set profile for specific domain
     */
    setDomainProfile(domain, profileName) {
        const profile = this.getProfile(profileName);
        this.domainOverrides.set(domain, profile.name);
        logger.log(`[YWCMS Profiles] ✓ Domain override: ${domain} → ${profile.name}`);
    }

    /**
     * Get profile for domain (with fallback to active profile)
     */
    getProfileForDomain(domain) {
        const override = this.domainOverrides.get(domain);
        if (override) {
            logger.log(`[YWCMS Profiles] Using domain override: ${domain} → ${override}`);
            return this.getProfile(override);
        }
        return this.getActiveProfile();
    }

    /**
     * Remove domain override
     */
    removeDomainProfile(domain) {
        const removed = this.domainOverrides.delete(domain);
        if (removed) {
            logger.log(`[YWCMS Profiles] ✓ Removed domain override: ${domain}`);
        }
        return removed;
    }

    /**
     * List all domain overrides
     */
    listDomainOverrides() {
        if (this.domainOverrides.size === 0) {
            logger.log('[YWCMS Profiles] No domain overrides set');
            return {};
        }
        
        logger.log('\n═══════════════════════════════════════════');
        logger.log('        DOMAIN PROFILE OVERRIDES');
        logger.log('═══════════════════════════════════════════\n');
        
        const overrides = {};
        for (const [domain, profile] of this.domainOverrides.entries()) {
            logger.log(`  ${domain} → ${profile}`);
            overrides[domain] = profile;
        }
        
        logger.log('═══════════════════════════════════════════\n');
        
        return overrides;
    }

    // ========================================
    // CUSTOM PROFILES
    // ========================================

    /**
     * Create custom profile
     */
    createCustomProfile(name, baseProfile, customizations = {}) {
        if (this.profiles[name]) {
            throw new Error(`Profile ${name} already exists`);
        }
        
        const base = this.getProfile(baseProfile);
        const custom = {
            name: name,
            description: customizations.description || `Custom profile based on ${baseProfile}`,
            behavior: { ...base.behavior, ...(customizations.behavior || {}) },
            session: { ...base.session, ...(customizations.session || {}) },
            monitoring: { ...base.monitoring, ...(customizations.monitoring || {}) },
            delays: { ...base.delays, ...(customizations.delays || {}) }
        };
        
        this.profiles[name] = custom;
        logger.log(`[YWCMS Profiles] ✓ Created custom profile: ${name}`);
        
        return custom;
    }

    /**
     * Delete custom profile (can't delete built-in profiles)
     */
    deleteCustomProfile(name) {
        const builtIn = ['paranoid', 'high', 'medium', 'low', 'stealth'];
        if (builtIn.includes(name)) {
            throw new Error(`Cannot delete built-in profile: ${name}`);
        }
        
        if (!this.profiles[name]) {
            throw new Error(`Profile not found: ${name}`);
        }
        
        delete this.profiles[name];
        
        // If this was the active profile, reset to medium
        if (this.activeProfile === name) {
            this.activeProfile = 'medium';
        }
        
        logger.log(`[YWCMS Profiles] ✓ Deleted custom profile: ${name}`);
    }

    // ========================================
    // PROFILE COMPARISON
    // ========================================

    /**
     * Compare two profiles
     */
    compareProfiles(profile1Name, profile2Name) {
        const p1 = this.getProfile(profile1Name);
        const p2 = this.getProfile(profile2Name);
        
        logger.log('\n═══════════════════════════════════════════');
        logger.log(`  PROFILE COMPARISON: ${profile1Name.toUpperCase()} vs ${profile2Name.toUpperCase()}`);
        logger.log('═══════════════════════════════════════════\n');
        
        logger.log(`Description:`);
        logger.log(`  ${profile1Name}: ${p1.description}`);
        logger.log(`  ${profile2Name}: ${p2.description}\n`);
        
        logger.log(`Max Actions/Session:`);
        logger.log(`  ${profile1Name}: ${p1.session.maxActionsPerSession}`);
        logger.log(`  ${profile2Name}: ${p2.session.maxActionsPerSession}\n`);
        
        logger.log(`Domain Cooldown:`);
        logger.log(`  ${profile1Name}: ${p1.session.domainCooldownMs / 1000}s`);
        logger.log(`  ${profile2Name}: ${p2.session.domainCooldownMs / 1000}s\n`);
        
        logger.log(`Typing Speed (min/max):`);
        logger.log(`  ${profile1Name}: ${p1.behavior.typingSpeedMin}-${p1.behavior.typingSpeedMax}ms`);
        logger.log(`  ${profile2Name}: ${p2.behavior.typingSpeedMin}-${p2.behavior.typingSpeedMax}ms\n`);
        
        logger.log(`Typo Rate:`);
        logger.log(`  ${profile1Name}: ${(p1.behavior.typoChance * 100).toFixed(1)}%`);
        logger.log(`  ${profile2Name}: ${(p2.behavior.typoChance * 100).toFixed(1)}%\n`);
        
        logger.log('═══════════════════════════════════════════\n');
    }

    // ========================================
    // PROFILE RECOMMENDATIONS
    // ========================================

    /**
     * Get recommended profile for domain based on known threats
     */
    recommendProfile(domain) {
        // High-security domains
        const highSecurityDomains = [
            'cloudflare', 'akamai', 'banking', 'financial',
            'government', 'ticketmaster', 'nike', 'supreme'
        ];
        
        // Medium-security domains
        const mediumSecurityDomains = [
            'amazon', 'ebay', 'google', 'facebook', 'twitter'
        ];
        
        const domainLower = domain.toLowerCase();
        
        // Check for high-security patterns
        for (const pattern of highSecurityDomains) {
            if (domainLower.includes(pattern)) {
                logger.log(`[YWCMS Profiles] 💡 Recommendation for ${domain}: PARANOID (high-security domain)`);
                return 'paranoid';
            }
        }
        
        // Check for medium-security patterns
        for (const pattern of mediumSecurityDomains) {
            if (domainLower.includes(pattern)) {
                logger.log(`[YWCMS Profiles] 💡 Recommendation for ${domain}: HIGH (medium-security domain)`);
                return 'high';
            }
        }
        
        // Default recommendation
        logger.log(`[YWCMS Profiles] 💡 Recommendation for ${domain}: MEDIUM (general use)`);
        return 'medium';
    }

    // ========================================
    // EXPORT/IMPORT
    // ========================================

    /**
     * Export profile configuration as JSON
     */
    exportProfile(profileName) {
        const profile = this.getProfile(profileName);
        return JSON.stringify(profile, null, 2);
    }

    /**
     * Import profile from JSON
     */
    importProfile(name, jsonString) {
        try {
            const profile = JSON.parse(jsonString);
            
            // Validate structure
            if (!profile.behavior || !profile.session || !profile.monitoring || !profile.delays) {
                throw new Error('Invalid profile structure');
            }
            
            this.profiles[name] = profile;
            logger.log(`[YWCMS Profiles] ✓ Imported profile: ${name}`);
            
            return profile;
        } catch (error) {
            throw new Error(`Failed to import profile: ${error.message}`);
        }
    }
}

module.exports = { YWCMSProfiles };
