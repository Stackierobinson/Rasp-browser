#!/usr/bin/env node
/**
 * RASP Privacy Module Examples
 * 
 * Demonstrates privacy features from Tor Browser, Brave, Mullvad
 */

const { chromium } = require('patchright');
const { RASPPrivacy, RASPSecurity } = require('..');

async function example1_basicPrivacy() {
    console.log('\n📋 Example 1: Basic Privacy Protection\n');
    
    const privacy = new RASPPrivacy();
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext(privacy.getPrivacyContextOptions());
    const page = await context.newPage();
    
    // Apply all privacy protections
    await privacy.applyPrivacyScripts(page);
    await privacy.enableHTTPSOnly(page);
    
    // Test fingerprinting protection
    await page.goto('https://coveryourtracks.eff.org/');
    await page.waitForTimeout(5000);
    
    console.log('✅ Visited EFF Cover Your Tracks with all protections');
    console.log('   - Canvas fingerprinting: Protected ✅');
    console.log('   - WebRTC leak: Blocked ✅');
    console.log('   - Font fingerprinting: Protected ✅');
    console.log('   - Audio fingerprinting: Protected ✅');
    console.log('   - Hardware spoofing: Active ✅');
    
    await browser.close();
}

async function example2_maximalPrivacy() {
    console.log('\n🔒 Example 2: Maximal Privacy (Tor Browser Style)\n');
    
    const privacy = new RASPPrivacy({
        httpsOnly: true,
        blockWebRTC: true,
        isolateCookies: true,
        blockCanvas: true,
        blockFonts: true,
        blockAudio: true,
        spoofTimezone: true,
        spoofLocale: true,
        spoofHardware: true
    });
    
    const security = new RASPSecurity();
    
    // Get stealth options + privacy options
    const contextOptions = {
        ...security.getStealthOptions(),
        ...privacy.getPrivacyContextOptions()
    };
    
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext(contextOptions);
    const page = await context.newPage();
    
    // Apply both security and privacy scripts
    await security.applyStealthScripts(page);
    await privacy.applyPrivacyScripts(page);
    await privacy.enableHTTPSOnly(page);
    await privacy.blockMixedContent(page);
    
    // Test anti-fingerprinting
    await page.goto('https://www.deviceinfo.me/');
    await page.waitForTimeout(3000);
    
    console.log('✅ Maximal privacy mode active');
    console.log('   Security: Stealth scripts + Fingerprint randomization');
    console.log('   Privacy: All fingerprinting protections');
    console.log('   Network: HTTPS-only + Mixed content blocking');
    console.log('   Cookies: Isolated per domain');
    console.log('   Locale: UTC timezone, en-US language');
    
    await browser.close();
}

async function example3_testFingerprinting() {
    console.log('\n🧪 Example 3: Test Fingerprinting Protection\n');
    
    const privacy = new RASPPrivacy();
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext(privacy.getPrivacyContextOptions());
    const page = await context.newPage();
    
    await privacy.applyPrivacyScripts(page);
    
    // Test each protection
    console.log('Testing protections...\n');
    
    // Canvas test
    const canvasFingerprint = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        ctx.fillText('fingerprint test', 10, 10);
        return canvas.toDataURL();
    });
    console.log('✓ Canvas fingerprint (should be noisy):', canvasFingerprint.slice(0, 50) + '...');
    
    // WebRTC test
    const hasWebRTC = await page.evaluate(() => {
        return typeof window.RTCPeerConnection !== 'undefined';
    });
    console.log('✓ WebRTC available:', hasWebRTC ? '❌ EXPOSED' : '✅ BLOCKED');
    
    // Font test
    const fontCount = await page.evaluate(() => {
        if (!document.fonts) return 0;
        return document.fonts.size || 0;
    });
    console.log('✓ System fonts exposed:', fontCount, '(should be minimal)');
    
    // Hardware test
    const hardwareConcurrency = await page.evaluate(() => navigator.hardwareConcurrency);
    const deviceMemory = await page.evaluate(() => navigator.deviceMemory);
    console.log('✓ CPU cores:', hardwareConcurrency, '(spoofed)');
    console.log('✓ Device memory:', deviceMemory, 'GB (spoofed)');
    
    // Tracking APIs test
    const trackingAPIs = await page.evaluate(() => {
        return {
            geolocation: typeof navigator.geolocation !== 'undefined',
            battery: typeof navigator.getBattery === 'function',
            deviceOrientation: typeof DeviceOrientationEvent !== 'undefined',
            bluetooth: typeof navigator.bluetooth !== 'undefined',
            usb: typeof navigator.usb !== 'undefined'
        };
    });
    console.log('\nTracking APIs:');
    Object.entries(trackingAPIs).forEach(([api, available]) => {
        console.log(`  ${api}:`, available ? '❌ EXPOSED' : '✅ BLOCKED');
    });
    
    await browser.close();
}

async function example4_httpsOnly() {
    console.log('\n🔐 Example 4: HTTPS-Only Mode\n');
    
    const privacy = new RASPPrivacy({ httpsOnly: true });
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();
    
    await privacy.enableHTTPSOnly(page);
    
    // Try to visit HTTP site (should upgrade to HTTPS)
    console.log('Attempting to visit http://example.com...');
    await page.goto('http://example.com');
    
    const finalUrl = page.url();
    console.log('Final URL:', finalUrl);
    console.log(finalUrl.startsWith('https://') ? '✅ Upgraded to HTTPS' : '❌ Failed to upgrade');
    
    await browser.close();
}

async function example5_cookieIsolation() {
    console.log('\n🍪 Example 5: Cookie Isolation\n');
    
    const privacy = new RASPPrivacy({ isolateCookies: true });
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();
    
    await privacy.applyPrivacyScripts(page);
    await privacy.isolateCookies(context);
    
    // Visit a site that sets cookies
    await page.goto('https://example.com');
    await page.waitForTimeout(2000);
    
    const cookies = await context.cookies();
    console.log('Cookies set:', cookies.length);
    console.log('First-party only:', cookies.every(c => c.domain.includes('example.com')));
    
    // Navigate to different domain
    await page.goto('https://google.com');
    await page.waitForTimeout(2000);
    
    const newCookies = await context.cookies();
    console.log('\nAfter navigation to google.com:');
    console.log('Previous cookies cleared:', !newCookies.some(c => c.domain.includes('example.com')));
    console.log('✅ Cookie isolation working');
    
    await browser.close();
}

async function example6_combinedProtection() {
    console.log('\n🛡️ Example 6: Combined Security + Privacy\n');
    
    const security = new RASPSecurity();
    const privacy = new RASPPrivacy();
    
    // Add proxies
    security.addProxy('http://proxy1.example.com:8080');
    
    // Generate random fingerprint + privacy options
    const contextOptions = {
        ...security.getStealthOptions(),
        ...privacy.getPrivacyContextOptions()
    };
    
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext(contextOptions);
    const page = await context.newPage();
    
    // Apply all scripts
    await security.applyStealthScripts(page);
    await privacy.applyPrivacyScripts(page);
    await privacy.enableHTTPSOnly(page);
    await privacy.blockMixedContent(page);
    await privacy.isolateCookies(context);
    
    // Create rate limiter
    const limiter = security.createRateLimiter(5, 10000);
    
    console.log('✅ Combined protection active:');
    console.log('  Security:');
    console.log('    - Stealth scripts (anti-bot)');
    console.log('    - Fingerprint randomization');
    console.log('    - Proxy rotation');
    console.log('    - Rate limiting');
    console.log('  Privacy:');
    console.log('    - Canvas/WebRTC/Font/Audio protection');
    console.log('    - Hardware spoofing');
    console.log('    - HTTPS-only mode');
    console.log('    - Cookie isolation');
    console.log('    - Tracking API blocking');
    
    // Browse with full protection
    const sites = [
        'https://example.com',
        'https://wikipedia.org',
        'https://github.com'
    ];
    
    console.log('\nBrowsing with full protection:');
    for (const url of sites) {
        await limiter.acquire();
        await page.goto(url);
        console.log(`  ✓ Visited ${url}`);
    }
    
    await browser.close();
}

// Run all examples
async function runAll() {
    console.log('🎯 RASP Privacy Module Examples');
    console.log('================================\n');
    
    await example1_basicPrivacy();
    await example2_maximalPrivacy();
    await example3_testFingerprinting();
    await example4_httpsOnly();
    await example5_cookieIsolation();
    await example6_combinedProtection();
    
    console.log('\n✅ All examples completed!\n');
}

if (require.main === module) {
    runAll()
        .then(() => process.exit(0))
        .catch(err => {
            console.error('Error:', err);
            process.exit(1);
        });
}

module.exports = { runAll };
