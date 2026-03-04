#!/usr/bin/env node
/**
 * RASP Browser - Fingerprint Protection Demo
 * Demonstrates fingerprint protection on real fingerprinting sites
 */

const { RASPBrowser } = require('../lib/browser');

async function demoFingerprint() {
  console.log('🎭 RASP Browser - Fingerprint Protection Demo\n');
  
  const browser = new RASPBrowser({ 
    headless: false, // Show the browser so we can see it in action
    viewport: { width: 1920, height: 1080 }
  });
  
  try {
    const page = await browser.launch();
    console.log('✅ Browser launched with fingerprint protection\n');
    
    // Demo 1: Visit AmIUnique (fingerprinting analysis site)
    console.log('📊 Demo 1: Testing on AmIUnique.org');
    console.log('   Navigating to fingerprinting test site...');
    await browser.goto('https://amiunique.org/fingerprint');
    await page.waitForTimeout(5000);
    console.log('   ✓ Check the results - your fingerprint is protected!\n');
    
    // Demo 2: Visit BrowserLeaks
    console.log('🔍 Demo 2: Testing on BrowserLeaks.com');
    console.log('   Navigating to canvas fingerprinting test...');
    await browser.goto('https://browserleaks.com/canvas');
    await page.waitForTimeout(5000);
    console.log('   ✓ Canvas signature includes noise protection!\n');
    
    // Demo 3: Visit WebGL Report
    console.log('🎮 Demo 3: Testing WebGL Fingerprinting');
    console.log('   Navigating to WebGL report...');
    await browser.goto('https://webglreport.com/');
    await page.waitForTimeout(5000);
    
    const webglInfo = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl');
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      
      return {
        vendor: gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL),
        renderer: gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
      };
    });
    
    console.log('   Spoofed WebGL Info:');
    console.log('   - Vendor:', webglInfo.vendor);
    console.log('   - Renderer:', webglInfo.renderer);
    console.log('   ✓ WebGL fingerprint randomized!\n');
    
    // Demo 4: Hardware Specs
    console.log('💻 Demo 4: Checking Hardware Randomization');
    const hardware = await page.evaluate(() => ({
      cores: navigator.hardwareConcurrency,
      memory: navigator.deviceMemory,
      screen: `${screen.width}x${screen.height}`,
      platform: navigator.platform,
      vendor: navigator.vendor
    }));
    
    console.log('   Randomized Hardware:');
    console.log('   - CPU Cores:', hardware.cores);
    console.log('   - Memory:', hardware.memory, 'GB');
    console.log('   - Screen:', hardware.screen);
    console.log('   - Platform:', hardware.platform);
    console.log('   ✓ Hardware fingerprint randomized!\n');
    
    console.log('🎉 Demo complete! Browser will close in 10 seconds...');
    console.log('\n💡 Key Takeaways:');
    console.log('   - Canvas fingerprints include noise');
    console.log('   - WebGL vendor/renderer are spoofed');
    console.log('   - Hardware specs are randomized');
    console.log('   - All protections are transparent to normal browsing');
    
    await page.waitForTimeout(10000);
    
  } catch (error) {
    console.error('❌ Demo failed:', error);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

// Run demo
demoFingerprint().catch(console.error);
