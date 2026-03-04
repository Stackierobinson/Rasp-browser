#!/usr/bin/env node
/**
 * Example: Creating Freelancer Account with YWCMS Security
 * 
 * This demonstrates how to use RASP + YWCMS to create a freelancer
 * account on platforms like Freelancer.com with maximum stealth.
 */

const { RASPBrowser } = require('../lib/browser');
const { YWCMS } = require('../lib/ywcms');

async function createFreelancerAccount() {
  console.log('🚀 Starting YWCMS-Protected Freelancer Signup\n');
  
  const browser = new RASPBrowser({
    headless: false,  // Show browser for demo
    antiDetection: true
  });
  
  try {
    // Launch RASP browser
    const page = await browser.launch();
    const context = page.context();
    
    // Initialize YWCMS with HIGH security profile
    const ywcms = new YWCMS(page, context);
    await ywcms.enable('high');
    console.log('✅ YWCMS enabled (HIGH security)\n');
    
    // Navigate to Freelancer.com with human behavior
    console.log('🌐 Navigating to Freelancer.com...');
    await ywcms.goto('https://www.freelancer.com/signup');
    
    // Simulate reading the page
    console.log('📖 Simulating page reading...');
    await ywcms.simulateReading();
    
    // Fill signup form with realistic typing
    console.log('⌨️  Filling signup form with human typing...');
    
    await ywcms.humanType('#username', 'marcus_sullivan_pm');
    await page.waitForTimeout(1500);
    
    await ywcms.humanType('#email', 'marcus.sullivan.pm@protonmail.com');
    await page.waitForTimeout(1200);
    
    await ywcms.humanType('#password', 'SecurePass123!@#');
    await page.waitForTimeout(1800);
    
    // Random micro-action (highlight text, then continue)
    console.log('🎭 Performing random micro-action...');
    await ywcms.highlightText('#email');
    await page.waitForTimeout(500);
    
    // Click signup button with natural mouse movement
    console.log('🖱️  Clicking signup button...');
    await ywcms.humanClick('button[type="submit"]');
    
    // Monitor for detection warnings
    console.log('\n🔍 Checking for bot detection...');
    const threats = await ywcms.detectThreats();
    
    if (threats.threatLevel > 0) {
      console.log(`⚠️  Detection warning! Threat level: ${threats.threatLevel}/5`);
      console.log('📊 Details:', threats);
    } else {
      console.log('✅ No bot detection triggered!');
    }
    
    // Get session stats
    const stats = ywcms.session.getStats('freelancer.com');
    console.log('\n📊 Session Statistics:');
    console.log(`   Actions: ${stats.actionCount}/${stats.maxActions}`);
    console.log(`   Duration: ${Math.round(stats.duration / 1000)}s`);
    console.log(`   Fingerprints: ${stats.fingerprintRotations} rotations`);
    
    console.log('\n✅ Signup complete! Check for verification email.\n');
    
    // Keep browser open for manual verification if needed
    console.log('⏸️  Browser will stay open for 30 seconds...');
    await page.waitForTimeout(30000);
    
  } catch (error) {
    console.error('❌ Error during signup:', error.message);
  } finally {
    await browser.close();
    console.log('\n🏁 Done!');
  }
}

// Run if executed directly
if (require.main === module) {
  createFreelancerAccount().catch(console.error);
}

module.exports = { createFreelancerAccount };
