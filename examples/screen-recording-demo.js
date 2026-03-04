#!/usr/bin/env node
/**
 * RASP Browser - Screen Recording Demo
 * Works in headless mode using Playwright's video recording!
 */

const { chromium } = require('patchright');
const path = require('path');

async function recordDemo() {
  console.log('🎥 RASP Browser - Screen Recording Demo\n');
  
  const outputPath = '/tmp/rasp-screen-recording.webm';
  const videoDir = '/tmp/rasp-videos';
  
  // Launch browser with video recording enabled
  const browser = await chromium.launch({
    headless: true, // Works headless!
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-blink-features=AutomationControlled'
    ]
  });
  
  // Create context with video recording
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: {
      dir: videoDir,
      size: { width: 1280, height: 720 }
    }
  });
  
  const page = await context.newPage();
  
  console.log('🚀 Recording browser session...\n');
  
  // Demo sites
  const sites = [
    { name: 'X.com', url: 'https://x.com' },
    { name: 'Facebook', url: 'https://facebook.com' },
    { name: 'OnlyFans', url: 'https://onlyfans.com' }
  ];
  
  for (const site of sites) {
    console.log(`📍 Visiting ${site.name}...`);
    
    await page.goto(site.url, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);
    
    // Scroll down
    await page.evaluate(() => window.scrollBy(0, 500));
    await page.waitForTimeout(2000);
    
    // Scroll up
    await page.evaluate(() => window.scrollBy(0, -500));
    await page.waitForTimeout(2000);
    
    // Check detection
    const webdriver = await page.evaluate(() => navigator.webdriver);
    console.log(`   🛡️  Bot Detection: ${webdriver ? '❌ DETECTED' : '✅ UNDETECTED'}`);
    
    await page.waitForTimeout(1000);
  }
  
  console.log('\n🎬 Stopping recording...');
  
  // Close to save video
  await context.close();
  await browser.close();
  
  // Get the video file
  const fs = require('fs');
  const files = fs.readdirSync(videoDir);
  const videoFile = files.find(f => f.endsWith('.webm'));
  
  if (videoFile) {
    const sourcePath = path.join(videoDir, videoFile);
    fs.renameSync(sourcePath, outputPath);
    
    const stats = fs.statSync(outputPath);
    console.log(`\n✅ Recording saved: ${outputPath}`);
    console.log(`   Size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
    console.log('\n📱 Ready to download!\n');
    
    // Cleanup
    fs.rmSync(videoDir, { recursive: true, force: true });
    
    return outputPath;
  } else {
    throw new Error('Video file not found');
  }
}

recordDemo()
  .then(videoPath => {
    console.log('🎉 Demo complete!');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Error:', error.message);
    process.exit(1);
  });
