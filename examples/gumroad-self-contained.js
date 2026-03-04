#!/usr/bin/env node
/**
 * Gumroad Signup with Self-Contained CAPTCHA Solving
 * Demonstrates real-world usage for automated account creation
 */

const { chromium } = require('patchright');
const { CaptchaSolver } = require('../lib/captcha-solver');
const { BehaviorEngine } = require('../lib/solvers/behavior-engine');

async function signupGumroad(email, password) {
  console.log('🚀 Gumroad Signup - Self-Contained CAPTCHA Solving\n');
  
  const browser = await chromium.launch({
    headless: false,
    args: ['--disable-blink-features=AutomationControlled', '--no-sandbox']
  });
  
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
  });
  
  const page = await context.newPage();
  const solver = new CaptchaSolver({ debug: true, behaviorFirst: true });
  const behavior = new BehaviorEngine({ debug: true });
  
  try {
    // Step 1: Navigate to signup
    console.log('📍 Navigating to Gumroad signup...');
    await page.goto('https://app.gumroad.com/signup');
    await page.waitForLoadState('domcontentloaded');
    await wait(2000, 3000);
    
    // Step 2: Fill form with human behavior
    console.log('📝 Filling signup form...');
    
    // Email field
    const emailField = page.locator('input[type="email"], input[name*="email"]');
    await humanType(page, emailField, email, behavior);
    await wait(500, 1000);
    
    // Password field
    const passwordField = page.locator('input[type="password"], input[name*="password"]');
    await humanType(page, passwordField, password, behavior);
    await wait(500, 1000);
    
    // Step 3: Detect and solve CAPTCHA
    console.log('🔍 Checking for CAPTCHA...');
    const captchaType = await solver.detectCaptchaType(page);
    
    if (captchaType) {
      console.log(`✓ Detected: ${captchaType}`);
      console.log('🧩 Solving CAPTCHA...');
      
      const solved = await solver.autoSolve(page);
      
      if (!solved) {
        console.log('❌ CAPTCHA solving failed');
        return false;
      }
      
      console.log('✅ CAPTCHA solved!');
    } else {
      console.log('✓ No CAPTCHA detected');
    }
    
    // Step 4: Submit form
    console.log('📤 Submitting form...');
    const submitBtn = page.locator('button[type="submit"], button:has-text("Sign up")');
    await submitBtn.click({ delay: randomInt(50, 120) });
    
    await wait(3000, 5000);
    
    // Step 5: Check result
    const url = page.url();
    if (url.includes('/dashboard') || url.includes('/welcome')) {
      console.log('✅ Signup successful!');
      return true;
    } else if (await page.locator('.error, [class*="error"]').isVisible().catch(() => false)) {
      const error = await page.locator('.error, [class*="error"]').textContent();
      console.log('❌ Signup failed:', error);
      return false;
    } else {
      console.log('⚠️  Signup status unclear, check manually');
      return false;
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    return false;
  } finally {
    console.log('\nKeeping browser open for inspection...');
    await wait(10000);
    await browser.close();
  }
}

/**
 * Human-like typing
 */
async function humanType(page, element, text, behavior) {
  await element.click();
  await wait(100, 300);
  
  const pattern = behavior.generateTypingPattern(text);
  
  for (const { char, delay } of pattern) {
    await element.pressSequentially(char, { delay });
  }
}

/**
 * Random wait
 */
async function wait(min, max) {
  const delay = max ? randomInt(min, max) : min;
  await new Promise(resolve => setTimeout(resolve, delay));
}

/**
 * Random integer
 */
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// CLI usage
if (require.main === module) {
  const email = process.argv[2] || `test${Date.now()}@example.com`;
  const password = process.argv[3] || 'SecurePass123!';
  
  console.log(`Email: ${email}`);
  console.log(`Password: ${password}\n`);
  
  signupGumroad(email, password)
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = { signupGumroad };
