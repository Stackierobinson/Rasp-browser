
/**
 * RASP Security Module
 * 
 * Comprehensive security features for browser automation:
 * - Credential vault
 * - Session management
 * - Proxy handling
 * - Fingerprint randomization
 * - SSL bypass
 * - Bot detection evasion
 */

const { Logger } = require('./logger');
const logger = new Logger('security.js');

const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');

class RASPSecurity {
    constructor(options = {}) {
        this.vaultPath = options.vaultPath || path.join(__dirname, '../.vault');
        this.encryptionKey = options.encryptionKey || process.env.RASP_VAULT_KEY;
        this.sessions = new Map();
        this.proxies = [];
        this.userAgents = [
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        ];
    }

    // ========================================
    // CREDENTIAL VAULT
    // ========================================

    /**
     * Encrypt sensitive data
     */
    encrypt(text) {
        if (!this.encryptionKey) {
            throw new Error('RASP_VAULT_KEY not set');
        }
        
        const iv = crypto.randomBytes(16);
        const key = crypto.scryptSync(this.encryptionKey, 'salt', 32);
        const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
        
        let encrypted = cipher.update(text, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        
        return iv.toString('hex') + ':' + encrypted;
    }

    /**
     * Decrypt sensitive data
     */
    decrypt(text) {
        if (!this.encryptionKey) {
            throw new Error('RASP_VAULT_KEY not set');
        }
        
        const parts = text.split(':');
        const iv = Buffer.from(parts[0], 'hex');
        const encrypted = parts[1];
        
        const key = crypto.scryptSync(this.encryptionKey, 'salt', 32);
        const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
        
        let decrypted = decipher.update(encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        
        return decrypted;
    }

    /**
     * Store credentials securely
     */
    async storeCredential(service, username, password) {
        const vault = await this.loadVault();
        
        vault[service] = {
            username,
            password: this.encrypt(password),
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        
        await this.saveVault(vault);
    }

    /**
     * Retrieve credentials
     */
    async getCredential(service) {
        const vault = await this.loadVault();
        
        if (!vault[service]) {
            return null;
        }
        
        return {
            username: vault[service].username,
            password: this.decrypt(vault[service].password)
        };
    }

    /**
     * Delete credentials
     */
    async deleteCredential(service) {
        const vault = await this.loadVault();
        delete vault[service];
        await this.saveVault(vault);
    }

    /**
     * List all stored services
     */
    async listServices() {
        const vault = await this.loadVault();
        return Object.keys(vault);
    }

    async loadVault() {
        try {
            const data = await fs.readFile(this.vaultPath, 'utf8');
            return JSON.parse(data);
        } catch (err) {
            if (err.code === 'ENOENT') {
                return {};
            }
            throw err;
        }
    }

    async saveVault(vault) {
        await fs.writeFile(this.vaultPath, JSON.stringify(vault, null, 2));
        await fs.chmod(this.vaultPath, 0o600); // Owner read/write only
    }

    // ========================================
    // SESSION MANAGEMENT
    // ========================================

    /**
     * Save browser session
     */
    async saveSession(name, cookies) {
        this.sessions.set(name, {
            cookies,
            savedAt: Date.now()
        });
        
        // Persist to disk
        const sessionPath = path.join(__dirname, '../.sessions');
        await fs.mkdir(sessionPath, { recursive: true });
        await fs.writeFile(
            path.join(sessionPath, `${name}.json`),
            JSON.stringify({ cookies, savedAt: Date.now() }, null, 2)
        );
    }

    /**
     * Load browser session
     */
    async loadSession(name) {
        // Try memory first
        if (this.sessions.has(name)) {
            return this.sessions.get(name).cookies;
        }
        
        // Load from disk
        try {
            const sessionPath = path.join(__dirname, '../.sessions', `${name}.json`);
            const data = await fs.readFile(sessionPath, 'utf8');
            const session = JSON.parse(data);
            this.sessions.set(name, session);
            return session.cookies;
        } catch (err) {
            return null;
        }
    }

    /**
     * Clear session
     */
    async clearSession(name) {
        this.sessions.delete(name);
        
        try {
            const sessionPath = path.join(__dirname, '../.sessions', `${name}.json`);
            await fs.unlink(sessionPath);
        } catch (err) {
            // Session file doesn't exist, that's OK
        }
    }

    // ========================================
    // PROXY MANAGEMENT
    // ========================================

    /**
     * Add proxy
     */
    addProxy(proxy) {
        // Format: http://user:pass@host:port or http://host:port
        this.proxies.push(proxy);
    }

    /**
     * Get random proxy
     */
    getRandomProxy() {
        if (this.proxies.length === 0) {
            return null;
        }
        return this.proxies[Math.floor(Math.random() * this.proxies.length)];
    }

    /**
     * Clear all proxies
     */
    clearProxies() {
        this.proxies = [];
    }

    // ========================================
    // USER AGENT ROTATION
    // ========================================

    /**
     * Get random user agent
     */
    getRandomUserAgent() {
        return this.userAgents[Math.floor(Math.random() * this.userAgents.length)];
    }

    /**
     * Add custom user agent
     */
    addUserAgent(ua) {
        if (!this.userAgents.includes(ua)) {
            this.userAgents.push(ua);
        }
    }

    // ========================================
    // FINGERPRINT RANDOMIZATION
    // ========================================

    /**
     * Generate random fingerprint
     */
    generateFingerprint() {
        const screens = [
            { width: 1920, height: 1080 },
            { width: 1366, height: 768 },
            { width: 1440, height: 900 },
            { width: 2560, height: 1440 }
        ];
        
        const screen = screens[Math.floor(Math.random() * screens.length)];
        
        return {
            userAgent: this.getRandomUserAgent(),
            viewport: {
                width: screen.width,
                height: screen.height
            },
            locale: 'en-US',
            timezoneId: 'America/New_York',
            deviceScaleFactor: 1,
            isMobile: false,
            hasTouch: false
        };
    }

    // ========================================
    // BOT DETECTION EVASION
    // ========================================

    /**
     * Get stealth context options
     */
    getStealthOptions() {
        const fingerprint = this.generateFingerprint();
        
        return {
            userAgent: fingerprint.userAgent,
            viewport: fingerprint.viewport,
            locale: fingerprint.locale,
            timezoneId: fingerprint.timezoneId,
            deviceScaleFactor: fingerprint.deviceScaleFactor,
            isMobile: fingerprint.isMobile,
            hasTouch: fingerprint.hasTouch,
            
            // Additional stealth settings
            ignoreHTTPSErrors: true,
            javaScriptEnabled: true,
            
            // Proxy if available
            proxy: this.getRandomProxy() ? {
                server: this.getRandomProxy()
            } : undefined
        };
    }

    /**
     * Apply stealth scripts to page
     */
    async applyStealthScripts(page) {
        // Override navigator properties
        await page.addInitScript(() => {
            // Webdriver detection
            Object.defineProperty(navigator, 'webdriver', {
                get: () => false
            });
            
            // Chrome detection
            window.chrome = {
                runtime: {}
            };
            
            // Permissions
            const originalQuery = window.navigator.permissions.query;
            window.navigator.permissions.query = (parameters) => (
                parameters.name === 'notifications' ?
                    Promise.resolve({ state: Notification.permission }) :
                    originalQuery(parameters)
            );
            
            // Plugins
            Object.defineProperty(navigator, 'plugins', {
                get: () => [1, 2, 3, 4, 5]
            });
            
            // Languages
            Object.defineProperty(navigator, 'languages', {
                get: () => ['en-US', 'en']
            });
        });
    }

    // ========================================
    // RATE LIMITING
    // ========================================

    /**
     * Rate limiter
     */
    createRateLimiter(maxRequests, windowMs) {
        const requests = [];
        
        return {
            async acquire() {
                const now = Date.now();
                
                // Remove old requests
                while (requests.length > 0 && requests[0] < now - windowMs) {
                    requests.shift();
                }
                
                // Check limit
                if (requests.length >= maxRequests) {
                    const oldestRequest = requests[0];
                    const waitTime = windowMs - (now - oldestRequest);
                    await new Promise(resolve => setTimeout(resolve, waitTime));
                    return this.acquire();
                }
                
                requests.push(now);
            }
        };
    }

    // ========================================
    // SSL/TLS BYPASS
    // ========================================

    /**
     * Get context with SSL bypass
     */
    getInsecureContextOptions() {
        return {
            ignoreHTTPSErrors: true,
            ...this.getStealthOptions()
        };
    }
}

module.exports = RASPSecurity;
