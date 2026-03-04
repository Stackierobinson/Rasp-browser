#!/usr/bin/env node
// RASP Browser - Basic signup example
// Practice task for Ash

const { RASPBrowser } = require('../lib/browser');

async function signup() {
  const browser = new RASPBrowser({
    headless: false,  // Show browser so you can see what's happening
    captchaSolver: 'vision'  // Free CAPTCHA solving mode
  });
  
  try {
    console.log('🚀 Launching RASP browser...');
    const page = await browser.launch();
    
    console.log('📍 Navigating to Zapier signup...');
    await browser.goto('https://zapier.com/sign-up');
    
    console.log('⏳ Waiting for form to load...');
    await browser.wait(2000);
    
    console.log('✍️ Filling signup form...');
    
    // Fill name
    await browser.humanType('#name', 'Ash Firestarter');
    await browser.wait(500);
    
    // Fill email
    await browser.humanType('#email', 'ash.test.' + Date.now() + '@proton.me');
    await browser.wait(500);
    
    // Fill password
    await browser.humanType('#password', 'SecurePass123!@#');
    await browser.wait(500);
    
    console.log('🔘 Clicking signup button...');
    await browser.humanClick('button[type="submit"]');
    
    console.log('⏳ Waiting for result...');
    await browser.wait(5000);
    
    // Check if we made it
    const currentUrl = await page.url();
    console.log('✅ Current URL:', currentUrl);
    
    if (currentUrl.includes('dashboard') || currentUrl.includes('welcome')) {
      console.log('🎉 SUCCESS! Signup completed!');
    } else if (currentUrl.includes('captcha') || currentUrl.includes('verify')) {
      console.log('🤖 CAPTCHA detected - RASP is solving it...');
      await browser.wait(10000);  // Give CAPTCHA solver time
    } else {
      console.log('🤔 Unknown result - check browser');
    }
    
    console.log('\n✨ Press Ctrl+C to close browser');
    await browser.wait(30000);  // Keep browser open so you can see result
    
  } catch(e) {
    console.error('❌ Error:', e.message);
  } finally {
    await browser.close();
  }
}

signup();
