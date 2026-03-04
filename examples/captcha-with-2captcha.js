/**
 * Example 3: reCAPTCHA Solving with 2Captcha API
 */

const { createBrowser, CaptchaSolver } = require('../index');

async function example() {
  const apiKey = process.env.TWOCAPTCHA_API_KEY;
  if (!apiKey) {
    throw new Error('Set TWOCAPTCHA_API_KEY environment variable');
  }

  const browser = await createBrowser();
  const solver = new CaptchaSolver(apiKey);
  
  try {
    // Navigate to page with reCAPTCHA
    await browser.goto('https://example.com/signup');
    
    // Fill form
    await browser.humanType('input[name="email"]', 'agent@example.com');
    
    // Solve CAPTCHA
    const sitekey = 'YOUR_SITE_KEY'; // Extract from page
    const token = await solver.solveRecaptchaV2(sitekey, browser.page.url());
    
    // Inject token
    await browser.page.evaluate((token) => {
      document.getElementById('g-recaptcha-response').value = token;
    }, token);
    
    // Submit form
    await browser.humanClick('button[type="submit"]');
    
    console.log('Signup completed with CAPTCHA solved!');
    
  } finally {
    await browser.close();
  }
}

example();
