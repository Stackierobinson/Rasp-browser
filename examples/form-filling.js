/**
 * Example 2: Form Filling with Human-Like Behavior
 */

const { createBrowser } = require('../index');

async function example() {
  const browser = await createBrowser();
  
  try {
    await browser.goto('https://httpbin.org/forms/post');
    
    // Human-like typing
    await browser.humanType('input[name="custname"]', 'AI Agent');
    await browser.humanType('input[name="custemail"]', 'agent@example.com');
    
    // Human-like click
    await browser.humanClick('button[type="submit"]');
    
    // Wait for response
    await browser.randomWait(2000, 3000);
    
    console.log('Form submitted successfully!');
    
  } finally {
    await browser.close();
  }
}

example();
