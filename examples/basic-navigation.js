/**
 * Example 1: Basic Navigation and Screenshot
 */

const { createBrowser } = require('../index');

async function example() {
  const browser = await createBrowser();
  
  try {
    // Navigate to a page
    await browser.goto('https://example.com');
    
    // Take a screenshot
    await browser.screenshot('./example-screenshot.png');
    
    // Get page content
    const content = await browser.content();
    console.log('Page title found:', content.includes('Example Domain'));
    
  } finally {
    await browser.close();
  }
}

example();
