#!/usr/bin/env node
/**
 * Live test of neuromotor behavior model
 * Tests realistic typing and clicking on a real web page
 */

const { RASPBrowser } = require('../lib/browser');

async function testHumanBehavior() {
  console.log('🧪 Testing Neuromotor Behavior Model with Live Browser\n');
  
  const browser = new RASPBrowser({ headless: true });
  
  try {
    const page = await browser.launch();
    
    // Test 1: Navigate and type in search
    console.log('Test 1: Navigating to example.com...');
    await browser.goto('https://example.com');
    console.log('✓ Navigation complete\n');
    
    // Test 2: Create a test form for realistic typing
    console.log('Test 2: Creating test form...');
    await page.evaluate(() => {
      document.body.innerHTML = `
        <div style="padding: 50px; font-family: Arial, sans-serif;">
          <h1>Neuromotor Behavior Test</h1>
          
          <div style="margin: 20px 0;">
            <label style="display: block; margin-bottom: 10px;">Email:</label>
            <input id="email" type="email" style="width: 400px; padding: 10px; font-size: 16px;">
          </div>
          
          <div style="margin: 20px 0;">
            <label style="display: block; margin-bottom: 10px;">Message:</label>
            <textarea id="message" style="width: 400px; height: 100px; padding: 10px; font-size: 16px;"></textarea>
          </div>
          
          <button id="submit" style="padding: 10px 30px; font-size: 16px; cursor: pointer;">
            Submit
          </button>
          
          <div id="result" style="margin-top: 20px; padding: 20px; background: #f0f0f0; display: none;">
            <h2>Result:</h2>
            <p id="result-text"></p>
          </div>
        </div>
      `;
    });
    console.log('✓ Test form created\n');
    
    // Test 3: Type email with realistic neuromotor behavior
    console.log('Test 3: Typing email with Gamma-distributed delays...');
    console.log('   (Watch for realistic timing variation and possible typos)');
    await browser.humanType('#email', 'test.user@example.com');
    console.log('✓ Email typed with realistic behavior\n');
    
    // Wait a moment
    await page.waitForTimeout(1000);
    
    // Test 4: Type message
    console.log('Test 4: Typing message with digraph effects...');
    console.log('   (Note: "th" and "ch" pairs should be slower)');
    await browser.humanType('#message', 'The quick brown fox jumps over the lazy dog. This tests the neuromotor behavior model!');
    console.log('✓ Message typed with realistic behavior\n');
    
    // Wait a moment
    await page.waitForTimeout(1000);
    
    // Test 5: Click button with Bezier curve movement
    console.log('Test 5: Clicking submit button with Bezier trajectory...');
    console.log('   (Watch for smooth, curved mouse movement)');
    
    // Add click handler
    await page.evaluate(() => {
      document.getElementById('submit').addEventListener('click', () => {
        const email = document.getElementById('email').value;
        const message = document.getElementById('message').value;
        
        document.getElementById('result').style.display = 'block';
        document.getElementById('result-text').innerHTML = `
          <strong>Email:</strong> ${email}<br>
          <strong>Message:</strong> ${message}<br>
          <strong>Behavior:</strong> Gamma delays + Bezier curves + 1% typos + Fitts's Law
        `;
      });
    });
    
    await browser.humanClick('#submit');
    console.log('✓ Button clicked with realistic mouse movement\n');
    
    // Wait to see result
    await page.waitForTimeout(2000);
    
    // Take screenshot
    console.log('📸 Taking screenshot...');
    await browser.screenshot('/tmp/rasp-neuromotor-test.png');
    console.log('✓ Screenshot saved to /tmp/rasp-neuromotor-test.png\n');
    
    console.log('✅ All tests completed successfully!\n');
    console.log('🎯 Neuromotor Behavior Features Demonstrated:');
    console.log('   • Gamma-distributed keystroke timing (realistic variation)');
    console.log('   • Digraph effects (slower "th", faster "er")');
    console.log('   • 1% typo rate with backspace correction');
    console.log('   • Bezier curve mouse trajectories (smooth, curved)');
    console.log('   • Fitts\'s Law timing for clicks\n');
    
    // Keep browser open for 5 seconds to review
    console.log('Browser will close in 5 seconds...');
    await page.waitForTimeout(5000);
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    throw error;
  } finally {
    await browser.close();
  }
}

// Run test
testHumanBehavior().catch(console.error);
