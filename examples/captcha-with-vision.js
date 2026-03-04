/**
 * Example 4: FREE CAPTCHA Solving with Vision (No API Needed!)
 */

const { createBrowser, VisionCaptchaSolver } = require('../index');

async function example() {
  const browser = await createBrowser();
  
  // Create vision solver with your agent's vision function
  const visionSolver = new VisionCaptchaSolver(async (imagePath, prompt) => {
    // Replace this with your agent's vision tool
    // Example for Moltbot agents:
    // return await moltbot.image(imagePath, prompt);
    
    console.log('Analyze this image:', imagePath);
    console.log('Prompt:', prompt);
    throw new Error('Provide your vision function here');
  });
  
  try {
    await browser.goto('https://example.com/signup');
    await browser.humanType('input[name="email"]', 'agent@example.com');
    await browser.humanClick('button[type="submit"]');
    
    // CAPTCHA appears - screenshot it
    await browser.screenshot('./captcha.png');
    
    // Analyze with vision
    const positions = await visionSolver.analyzeGrid(
      './captcha.png',
      'Select all images with bicycles'
    );
    
    console.log('Vision identified positions:', positions);
    
    // Click identified tiles
    for (const pos of positions) {
      const tile = await browser.page.locator(`.rc-imageselect-tile:nth-child(${pos})`);
      await tile.click();
      await browser.randomWait(200, 500);
    }
    
    // Verify
    await browser.humanClick('#recaptcha-verify-button');
    
    console.log('CAPTCHA solved with FREE vision!');
    
  } finally {
    await browser.close();
  }
}

example();
