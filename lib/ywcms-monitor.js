
/**
 * YWCMS Detection Monitor
 * 
 * Real-time bot detection monitoring:
 * - Detect CAPTCHA challenges (reCAPTCHA, hCaptcha, etc.)
 * - Identify bot detection scripts (PerimeterX, Cloudflare, DataDome, etc.)
 * - Monitor suspicious page behavior
 * - Alert on detection events
 * - Comprehensive logging
 * 
 * Part of: You Won't Catch Me Slippin' (YWCMS) Security Suite
 * Created: 2026-02-24
 */

const { Logger } = require('./logger');
const logger = new Logger('ywcms-monitor.js');

const fs = require('fs').promises;
const path = require('path');

class YWCMSMonitor {
    constructor(page, options = {}) {
        this.page = page;
        this.options = {
            // Detection thresholds
            requestBlockThreshold: 3,
            captchaAutoAlert: true,
            
            // Logging
            logPath: path.join(__dirname, '../.ywcms-detections.log'),
            verboseLogging: false,
            
            // Monitoring intervals
            continuousMonitoring: true,
            monitoringIntervalMs: 5000,
            
            ...options
        };
        
        this.detectionEvents = [];
        this.blockedRequests = [];
        this.detectedScripts = new Set();
        this.monitoringActive = false;
        this.monitoringInterval = null;
        
        // Known bot detection signatures
        this.signatures = {
            captcha: {
                recaptcha: ['google.com/recaptcha', 'recaptcha', 'g-recaptcha'],
                hcaptcha: ['hcaptcha.com', 'h-captcha'],
                funcaptcha: ['funcaptcha.com', 'arkoselabs.com'],
                cloudflare: ['challenges.cloudflare.com', 'cf-challenge'],
                generic: ['captcha', 'challenge']
            },
            botDetection: {
                perimeterx: ['perimeterx.net', 'px-cdn.net', '_px', 'PerimeterX'],
                datadome: ['datadome.co', 'dd_', 'DataDome'],
                cloudflare: ['cloudflare.com/cdn-cgi/', '__cf_', 'Cloudflare'],
                akamai: ['akamai.net/security', 'akam', 'Akamai'],
                shapesecurity: ['shape', 'shapesecurity'],
                distilnetworks: ['distilnetworks', 'distil_'],
                imperva: ['incapsula', 'imperva']
            },
            blocking: {
                ipBan: ['access denied', 'ip blocked', 'banned'],
                rateLimit: ['rate limit', 'too many requests', '429'],
                botBlock: ['bot detected', 'automated', 'unusual traffic']
            }
        };
    }

    // ========================================
    // MONITORING SETUP
    // ========================================

    /**
     * Start continuous monitoring
     */
    async startMonitoring() {
        logger.log('[YWCMS Monitor] 🔍 Starting detection monitoring...');
        
        // Set up request interceptors
        await this.setupRequestMonitoring();
        
        // Set up page event listeners
        await this.setupPageMonitoring();
        
        // Start continuous checks
        if (this.options.continuousMonitoring) {
            this.startContinuousMonitoring();
        }
        
        this.monitoringActive = true;
        logger.log('[YWCMS Monitor] ✓ Monitoring active');
    }

    /**
     * Stop monitoring
     */
    stopMonitoring() {
        logger.log('[YWCMS Monitor] Stopping monitoring...');
        
        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
            this.monitoringInterval = null;
        }
        
        this.monitoringActive = false;
        logger.log('[YWCMS Monitor] ✓ Monitoring stopped');
    }

    /**
     * Set up request monitoring
     */
    async setupRequestMonitoring() {
        // Monitor requests
        this.page.on('request', (request) => {
            const url = request.url();
            
            // Check for bot detection scripts
            for (const [vendor, patterns] of Object.entries(this.signatures.botDetection)) {
                for (const pattern of patterns) {
                    if (url.includes(pattern)) {
                        this.recordDetection('bot_detection_script', {
                            vendor: vendor,
                            url: url,
                            pattern: pattern
                        });
                        this.detectedScripts.add(vendor);
                    }
                }
            }
        });

        // Monitor responses
        this.page.on('response', async (response) => {
            const status = response.status();
            const url = response.url();
            
            // Check for blocking responses
            if (status === 403 || status === 429) {
                this.blockedRequests.push({
                    url: url,
                    status: status,
                    timestamp: Date.now()
                });
                
                this.recordDetection('blocked_request', {
                    url: url,
                    status: status,
                    statusText: response.statusText()
                });
                
                // Alert if threshold exceeded
                if (this.blockedRequests.length >= this.options.requestBlockThreshold) {
                    await this.alert('CRITICAL: Multiple requests blocked!', {
                        count: this.blockedRequests.length,
                        urls: this.blockedRequests.map(r => r.url)
                    });
                }
            }
        });
    }

    /**
     * Set up page monitoring
     */
    async setupPageMonitoring() {
        // Monitor console errors (may indicate detection)
        this.page.on('console', msg => {
            if (msg.type() === 'error' && this.options.verboseLogging) {
                const text = msg.text();
                if (text.includes('security') || text.includes('blocked') || text.includes('denied')) {
                    this.recordDetection('console_error', { message: text });
                }
            }
        });
    }

    /**
     * Start continuous monitoring checks
     */
    startContinuousMonitoring() {
        this.monitoringInterval = setInterval(async () => {
            await this.performMonitoringCheck();
        }, this.options.monitoringIntervalMs);
    }

    // ========================================
    // DETECTION CHECKS
    // ========================================

    /**
     * Perform comprehensive monitoring check
     */
    async performMonitoringCheck() {
        try {
            // Check for CAPTCHAs
            const captcha = await this.detectCaptcha();
            if (captcha.detected) {
                this.recordDetection('captcha', captcha);
                
                if (this.options.captchaAutoAlert) {
                    await this.alert('CAPTCHA Detected!', captcha);
                }
            }
            
            // Check for bot detection behavior
            await this.detectBotDetectionBehavior();
            
            // Check page content for blocking messages
            await this.detectBlockingMessages();
            
        } catch (error) {
            if (this.options.verboseLogging) {
                logger.log(`[YWCMS Monitor] Monitoring check error: ${error.message}`);
            }
        }
    }

    /**
     * Detect CAPTCHA challenges
     */
    async detectCaptcha() {
        try {
            const result = await this.page.evaluate((signatures) => {
                const detected = {
                    type: null,
                    element: null,
                    visible: false
                };
                
                // Check for reCAPTCHA
                for (const pattern of signatures.captcha.recaptcha) {
                    const el = document.querySelector(`[class*="${pattern}"], [id*="${pattern}"]`);
                    if (el) {
                        detected.type = 'recaptcha';
                        detected.element = el.tagName;
                        detected.visible = el.offsetParent !== null;
                        break;
                    }
                }
                
                // Check for hCaptcha
                if (!detected.type) {
                    for (const pattern of signatures.captcha.hcaptcha) {
                        const el = document.querySelector(`[class*="${pattern}"], [id*="${pattern}"]`);
                        if (el) {
                            detected.type = 'hcaptcha';
                            detected.element = el.tagName;
                            detected.visible = el.offsetParent !== null;
                            break;
                        }
                    }
                }
                
                // Check for Cloudflare challenge
                if (!detected.type) {
                    const cfChallenge = document.querySelector('#cf-challenge-running, .cf-browser-verification');
                    if (cfChallenge) {
                        detected.type = 'cloudflare';
                        detected.element = 'div';
                        detected.visible = true;
                    }
                }
                
                // Check for generic CAPTCHA
                if (!detected.type) {
                    const bodyText = document.body.innerText.toLowerCase();
                    if (bodyText.includes('captcha') || bodyText.includes('not a robot')) {
                        detected.type = 'generic';
                        detected.element = 'unknown';
                        detected.visible = true;
                    }
                }
                
                return {
                    detected: detected.type !== null,
                    ...detected
                };
            }, this.signatures);
            
            return result;
            
        } catch (error) {
            return { detected: false, error: error.message };
        }
    }

    /**
     * Detect bot detection behavior patterns
     */
    async detectBotDetectionBehavior() {
        try {
            const behavior = await this.page.evaluate(() => {
                const issues = [];
                
                // Check for suspicious redirects
                if (window.location.href.includes('challenge') || 
                    window.location.href.includes('verify')) {
                    issues.push('challenge_redirect');
                }
                
                // Check for invisible iframes (common in bot detection)
                const iframes = document.querySelectorAll('iframe');
                for (const iframe of iframes) {
                    if (iframe.style.display === 'none' || iframe.style.visibility === 'hidden') {
                        const src = iframe.src || '';
                        if (src.includes('perimeterx') || src.includes('datadome') || src.includes('recaptcha')) {
                            issues.push('hidden_detection_iframe');
                            break;
                        }
                    }
                }
                
                // Check for fingerprinting scripts
                if (window.PerimeterX || window._pxAppId) {
                    issues.push('perimeterx_detected');
                }
                if (window.DD_RUM || window.datadome) {
                    issues.push('datadome_detected');
                }
                
                return issues;
            });
            
            if (behavior.length > 0) {
                this.recordDetection('bot_detection_behavior', { behaviors: behavior });
            }
            
        } catch (error) {
            // Silently fail
        }
    }

    /**
     * Detect blocking messages in page content
     */
    async detectBlockingMessages() {
        try {
            const blocking = await this.page.evaluate((signatures) => {
                const bodyText = document.body.innerText.toLowerCase();
                const detected = [];
                
                // Check for IP ban messages
                for (const pattern of signatures.blocking.ipBan) {
                    if (bodyText.includes(pattern.toLowerCase())) {
                        detected.push({ type: 'ip_ban', pattern: pattern });
                    }
                }
                
                // Check for rate limiting
                for (const pattern of signatures.blocking.rateLimit) {
                    if (bodyText.includes(pattern.toLowerCase())) {
                        detected.push({ type: 'rate_limit', pattern: pattern });
                    }
                }
                
                // Check for bot blocking
                for (const pattern of signatures.blocking.botBlock) {
                    if (bodyText.includes(pattern.toLowerCase())) {
                        detected.push({ type: 'bot_block', pattern: pattern });
                    }
                }
                
                return detected;
            }, this.signatures);
            
            if (blocking.length > 0) {
                this.recordDetection('blocking_message', { messages: blocking });
                await this.alert('BLOCKING MESSAGE DETECTED!', { messages: blocking });
            }
            
        } catch (error) {
            // Silently fail
        }
    }

    // ========================================
    // EVENT RECORDING & ALERTING
    // ========================================

    /**
     * Record detection event
     */
    recordDetection(type, details = {}) {
        const event = {
            type: type,
            timestamp: Date.now(),
            url: this.page.url(),
            ...details
        };
        
        this.detectionEvents.push(event);
        
        // Log to console
        logger.log(`[YWCMS Monitor] 🚨 Detection: ${type}`);
        if (this.options.verboseLogging) {
            logger.log('  Details:', JSON.stringify(details, null, 2));
        }
        
        // Log to file
        this.logToFile(event);
    }

    /**
     * Alert on critical detection
     */
    async alert(message, details = {}) {
        logger.log('\n⚠️ ═══════════════════════════════════════════');
        logger.log(`   YWCMS DETECTION ALERT`);
        logger.log('═══════════════════════════════════════════');
        logger.log(`\n${message}\n`);
        logger.log('Details:', JSON.stringify(details, null, 2));
        logger.log('═══════════════════════════════════════════\n');
    }

    /**
     * Log event to file
     */
    async logToFile(event) {
        try {
            const logEntry = `[${new Date(event.timestamp).toISOString()}] ${event.type}: ${JSON.stringify(event)}\n`;
            await fs.appendFile(this.options.logPath, logEntry);
        } catch (error) {
            // Silently fail - logging shouldn't break monitoring
        }
    }

    // ========================================
    // REPORTING & ANALYTICS
    // ========================================

    /**
     * Get detection summary
     */
    getDetectionSummary() {
        const summary = {
            totalEvents: this.detectionEvents.length,
            byType: {},
            detectedScripts: Array.from(this.detectedScripts),
            blockedRequests: this.blockedRequests.length,
            recentEvents: this.detectionEvents.slice(-10)
        };
        
        // Count by type
        for (const event of this.detectionEvents) {
            summary.byType[event.type] = (summary.byType[event.type] || 0) + 1;
        }
        
        return summary;
    }

    /**
     * Print detection report
     */
    printDetectionReport() {
        const summary = this.getDetectionSummary();
        
        logger.log('\n═══════════════════════════════════════════');
        logger.log('      YWCMS DETECTION REPORT');
        logger.log('═══════════════════════════════════════════');
        
        logger.log(`\n📊 Total Detection Events: ${summary.totalEvents}`);
        
        if (Object.keys(summary.byType).length > 0) {
            logger.log('\n🔍 Events by Type:');
            for (const [type, count] of Object.entries(summary.byType)) {
                logger.log(`  - ${type}: ${count}`);
            }
        }
        
        if (summary.detectedScripts.length > 0) {
            logger.log('\n🤖 Detected Bot Protection:');
            for (const script of summary.detectedScripts) {
                logger.log(`  - ${script}`);
            }
        }
        
        logger.log(`\n🚫 Blocked Requests: ${summary.blockedRequests}`);
        
        if (summary.recentEvents.length > 0) {
            logger.log('\n📝 Recent Events:');
            for (const event of summary.recentEvents) {
                const time = new Date(event.timestamp).toLocaleTimeString();
                logger.log(`  [${time}] ${event.type}`);
            }
        }
        
        logger.log('═══════════════════════════════════════════\n');
        
        return summary;
    }

    /**
     * Clear detection history
     */
    clearHistory() {
        this.detectionEvents = [];
        this.blockedRequests = [];
        this.detectedScripts.clear();
        logger.log('[YWCMS Monitor] Detection history cleared');
    }

    /**
     * Get current threat level (0-5)
     */
    getThreatLevel() {
        const recentEvents = this.detectionEvents.filter(
            e => Date.now() - e.timestamp < 60000 // Last minute
        );
        
        let threatLevel = 0;
        
        // Increase threat level based on recent events
        if (recentEvents.length > 0) threatLevel = 1;
        if (recentEvents.length > 3) threatLevel = 2;
        if (this.blockedRequests.length > 0) threatLevel = 3;
        if (this.detectedScripts.size > 0) threatLevel = 4;
        if (recentEvents.some(e => e.type === 'blocking_message')) threatLevel = 5;
        
        return {
            level: threatLevel,
            description: ['None', 'Low', 'Medium', 'High', 'Critical', 'SEVERE'][threatLevel],
            recentEvents: recentEvents.length
        };
    }
}

module.exports = { YWCMSMonitor };
