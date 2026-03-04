#!/usr/bin/env node
/**
 * Example: Self-Contained CAPTCHA Solving
 * NO external APIs required - all solving is done locally
 * 
 * Demonstrates:
 * - Auto-detection of CAPTCHA type
 * - Behavioral bypass strategies
 * - Vision-based solving
 * - Human-like interactions
 */

const { chromium } = require('patchright');
const { CaptchaSolver } = require('../lib/captcha-solver');

async function main() {
  console.log('🤖 RASP Browser - Self-Contained CAPTCHA Solving Demo\n');
  
  // Launch stealth browser
  const browser = await chromium.launch({
    headless: false,  // Watch it work!
    args: [
      '--disable-blink-features=AutomationControlled',
      '--no-sandbox'
    ]
  });
  
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  });
  
  const page = await context.newPage();
  
  // Initialize solver
  const solver = new CaptchaSolver({
    mode: 'self-contained',
    visionEnabled: true,
    behaviorFirst: true,
    debug: true
  });
  
  try {
    // Example 1: reCAPTCHA v2 demo
    console.log('📋 Test 1: reCAPTCHA v2');
    console.log('Navigate to: https://www.google.com/recaptcha/api2/demo');
    
    await page.goto('https://www.google.com/recaptcha/api2/demo');
    await page.waitForLoadState('domcontentloaded');
    
    console.log('Attempting to solve...\n');
    const solved1 = await solver.autoSolve(page);
    
    if (solved1) {
      console.log('✅ reCAPTCHA v2 SOLVED!\n');
    } else {
      console.log('❌ reCAPTCHA v2 failed\n');
    }
    
    await wait(3000);
    
    // Example 2: hCaptcha demo
    console.log('📋 Test 2: hCaptcha');
    console.log('Navigate to: https://accounts.hcaptcha.com/demo');
    
    await page.goto('https://accounts.hcaptcha.com/demo');
    await page.waitForLoadState('domcontentloaded');
    
    console.log('Attempting to solve...\n');
    const solved2 = await solver.autoSolve(page);
    
    if (solved2) {
      console.log('✅ hCaptcha SOLVED!\n');
    } else {
      console.log('❌ hCaptcha failed\n');
    }
    
    // Show statistics
    console.log('\n📊 Statistics:');
    const stats = solver.getStats();
    console.log(`Total attempts: ${stats.attempts}`);
    console.log(`Successes: ${stats.successes}`);
    console.log(`Success rate: ${stats.successRate}`);
    
    if (Object.keys(stats.byType).length > 0) {
      console.log('\nBy CAPTCHA type:');
      for (const [type, data] of Object.entries(stats.byType)) {
        console.log(`  ${type}: ${data.successes}/${data.attempts} (${data.rate})`);
      }
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    console.log('\nPress Ctrl+C to exit...');
    // Keep browser open to see results
    await wait(30000);
    await browser.close();
  }
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Run if executed directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { main };
