#!/usr/bin/env node
/**
 * RASP Security Module Examples
 * 
 * Demonstrates all security features:
 * - Credential vault
 * - Session management
 * - Proxy rotation
 * - Fingerprint randomization
 * - Bot detection evasion
 */

const { RASPSecurity, createBrowser } = require('..');
const { chromium } = require('patchright');

async function examples() {
    const security = new RASPSecurity({
        encryptionKey: process.env.RASP_VAULT_KEY || 'your-encryption-key-here'
    });

    // ========================================
    // EXAMPLE 1: Credential Vault
    // ========================================
    
    console.log('\n📦 Example 1: Credential Vault\n');
    
    // Store credentials securely
    await security.storeCredential('github', 'echo-autonomous', 'supersecret123');
    await security.storeCredential('twitter', '@skysignalai', 'twitterpass456');
    
    // Retrieve credentials
    const githubCreds = await security.getCredential('github');
    console.log('GitHub username:', githubCreds.username);
    console.log('GitHub password:', '***' + githubCreds.password.slice(-3)); // Last 3 chars
    
    // List all stored services
    const services = await security.listServices();
    console.log('Stored services:', services);
    
    // Delete credentials
    await security.deleteCredential('twitter');
    console.log('Deleted Twitter credentials');

    // ========================================
    // EXAMPLE 2: Session Management
    // ========================================
    
    console.log('\n🔐 Example 2: Session Management\n');
    
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();
    
    // Navigate and login (simulated)
    await page.goto('https://example.com');
    
    // Save session (cookies)
    const cookies = await context.cookies();
    await security.saveSession('example-session', cookies);
    console.log('Saved session with', cookies.length, 'cookies');
    
    await browser.close();
    
    // Load session later (new browser)
    const browser2 = await chromium.launch({ headless: true });
    const context2 = await browser2.newContext();
    
    const savedCookies = await security.loadSession('example-session');
    if (savedCookies) {
        await context2.addCookies(savedCookies);
        console.log('Loaded session with', savedCookies.length, 'cookies');
    }
    
    await browser2.close();
    
    // Clear session
    await security.clearSession('example-session');
    console.log('Cleared session');

    // ========================================
    // EXAMPLE 3: Proxy Rotation
    // ========================================
    
    console.log('\n🌐 Example 3: Proxy Rotation\n');
    
    // Add proxies
    security.addProxy('http://proxy1.example.com:8080');
    security.addProxy('http://proxy2.example.com:8080');
    security.addProxy('http://user:pass@proxy3.example.com:8080');
    
    // Get random proxy
    const proxy1 = security.getRandomProxy();
    const proxy2 = security.getRandomProxy();
    console.log('Random proxy 1:', proxy1);
    console.log('Random proxy 2:', proxy2);
    
    // Clear proxies
    security.clearProxies();
    console.log('Cleared all proxies');

    // ========================================
    // EXAMPLE 4: Fingerprint Randomization
    // ========================================
    
    console.log('\n🎭 Example 4: Fingerprint Randomization\n');
    
    // Generate random fingerprints
    const fp1 = security.generateFingerprint();
    const fp2 = security.generateFingerprint();
    
    console.log('Fingerprint 1:');
    console.log('  User-Agent:', fp1.userAgent.slice(0, 50) + '...');
    console.log('  Viewport:', fp1.viewport);
    console.log('  Locale:', fp1.locale);
    
    console.log('\nFingerprint 2:');
    console.log('  User-Agent:', fp2.userAgent.slice(0, 50) + '...');
    console.log('  Viewport:', fp2.viewport);
    
    // Custom user agent
    security.addUserAgent('Mozilla/5.0 (Custom Bot 1.0)');
    const customUA = security.getRandomUserAgent();
    console.log('\nRandom UA:', customUA.slice(0, 50) + '...');

    // ========================================
    // EXAMPLE 5: Stealth Browser
    // ========================================
    
    console.log('\n🥷 Example 5: Stealth Browser\n');
    
    // Launch browser with stealth options
    const stealthOptions = security.getStealthOptions();
    console.log('Stealth options:', {
        userAgent: stealthOptions.userAgent.slice(0, 50) + '...',
        viewport: stealthOptions.viewport,
        locale: stealthOptions.locale
    });
    
    const browser3 = await chromium.launch({ headless: true });
    const context3 = await browser3.newContext(stealthOptions);
    const page3 = await context3.newPage();
    
    // Apply stealth scripts
    await security.applyStealthScripts(page3);
    
    // Test bot detection
    await page3.goto('https://bot.sannysoft.com');
    await page3.waitForTimeout(2000);
    
    console.log('Visited bot detection site with stealth enabled');
    
    await browser3.close();

    // ========================================
    // EXAMPLE 6: Rate Limiting
    // ========================================
    
    console.log('\n⏱️  Example 6: Rate Limiting\n');
    
    // Create rate limiter: max 5 requests per 10 seconds
    const limiter = security.createRateLimiter(5, 10000);
    
    console.log('Making 5 requests (should be instant)...');
    const start = Date.now();
    
    for (let i = 1; i <= 5; i++) {
        await limiter.acquire();
        console.log(`Request ${i} at ${Date.now() - start}ms`);
    }
    
    console.log('\nMaking 6th request (should wait)...');
    await limiter.acquire();
    console.log(`Request 6 at ${Date.now() - start}ms (waited for rate limit)`);

    // ========================================
    // EXAMPLE 7: Insecure Context (SSL Bypass)
    // ========================================
    
    console.log('\n🔓 Example 7: SSL Bypass\n');
    
    const insecureOptions = security.getInsecureContextOptions();
    console.log('Insecure options:', {
        ignoreHTTPSErrors: insecureOptions.ignoreHTTPSErrors,
        userAgent: insecureOptions.userAgent.slice(0, 50) + '...'
    });
    
    const browser4 = await chromium.launch({ headless: true });
    const context4 = await browser4.newContext(insecureOptions);
    const page4 = await context4.newPage();
    
    // Can now visit sites with invalid SSL certificates
    console.log('SSL errors will be ignored');
    
    await browser4.close();

    console.log('\n✅ All security examples completed!\n');
}

// Run examples
if (require.main === module) {
    examples()
        .then(() => process.exit(0))
        .catch(err => {
            console.error('Error:', err);
            process.exit(1);
        });
}

module.exports = { examples };
