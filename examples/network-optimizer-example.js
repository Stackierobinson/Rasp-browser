#!/usr/bin/env node
/**
 * Network Optimizer Usage Example
 * Demonstrates HTTP/2 connection pooling and request prioritization
 */

const { RASPBrowser } = require('../lib/browser');

async function example1_BasicUsage() {
  console.log('📘 Example 1: Basic Network Optimizer Usage\n');

  const browser = new RASPBrowser({
    headless: true,
    enableNetworkOptimizer: true  // Enabled by default
  });

  await browser.launch();
  await browser.goto('https://github.com');
  
  // Get network statistics
  const stats = await browser.getNetworkStats();
  console.log(`Total requests: ${stats.totalRequests}`);
  console.log(`Connection pools: ${stats.connectionPools}`);
  console.log(`Prioritized requests: ${stats.prioritizedRequests}`);
  
  await browser.close();
}

async function example2_BlockResources() {
  console.log('\n📘 Example 2: Block Images and Media for Speed\n');

  const browser = new RASPBrowser({
    headless: true,
    enableNetworkOptimizer: true,
    blockImages: true,      // Block images
    blockMedia: true,       // Block videos/audio
    blockFonts: false       // Allow fonts
  });

  await browser.launch();
  await browser.goto('https://news.ycombinator.com');
  
  // Print detailed statistics
  browser.printNetworkStats();
  
  await browser.close();
}

async function example3_CustomBlockList() {
  console.log('\n📘 Example 3: Custom Block List (Ad Blockers)\n');

  const browser = new RASPBrowser({
    headless: true,
    enableNetworkOptimizer: true,
    customBlockList: [
      'google-analytics',
      'doubleclick',
      'facebook.com/tr',
      'googletagmanager',
      'ads',
      'analytics',
      'tracking'
    ]
  });

  await browser.launch();
  await browser.goto('https://techcrunch.com');
  
  const stats = await browser.getNetworkStats();
  console.log(`Blocked ${stats.blockedRequests} tracking/ad requests`);
  
  await browser.close();
}

async function example4_DisableOptimizer() {
  console.log('\n📘 Example 4: Disable Network Optimizer\n');

  const browser = new RASPBrowser({
    headless: true,
    enableNetworkOptimizer: false  // Disabled
  });

  await browser.launch();
  await browser.goto('https://example.com');
  
  const stats = await browser.getNetworkStats();
  console.log('Network optimizer disabled:', stats === null);
  
  await browser.close();
}

async function example5_PerformanceComparison() {
  console.log('\n📘 Example 5: Performance Comparison\n');

  // Without optimizer
  console.log('Loading without optimizer...');
  const browser1 = new RASPBrowser({
    headless: true,
    enableNetworkOptimizer: false
  });
  await browser1.launch();
  const start1 = Date.now();
  await browser1.goto('https://github.com');
  const time1 = Date.now() - start1;
  await browser1.close();
  console.log(`Time without optimizer: ${time1}ms`);

  // With optimizer
  console.log('\nLoading with optimizer + image blocking...');
  const browser2 = new RASPBrowser({
    headless: true,
    enableNetworkOptimizer: true,
    blockImages: true,
    blockMedia: true
  });
  await browser2.launch();
  const start2 = Date.now();
  await browser2.goto('https://github.com');
  const time2 = Date.now() - start2;
  
  const stats = await browser2.getNetworkStats();
  console.log(`Time with optimizer: ${time2}ms`);
  console.log(`Speedup: ${((time1 - time2) / time1 * 100).toFixed(1)}%`);
  console.log(`Blocked requests: ${stats.blockedRequests}`);
  
  await browser2.close();
}

// Run examples
async function runExamples() {
  try {
    await example1_BasicUsage();
    await example2_BlockResources();
    await example3_CustomBlockList();
    await example4_DisableOptimizer();
    await example5_PerformanceComparison();
    
    console.log('\n✅ All examples completed!\n');
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

// Uncomment to run all examples:
// runExamples();

// Or run individual examples:
if (require.main === module) {
  const exampleNum = process.argv[2] || '1';
  
  switch (exampleNum) {
    case '1':
      example1_BasicUsage();
      break;
    case '2':
      example2_BlockResources();
      break;
    case '3':
      example3_CustomBlockList();
      break;
    case '4':
      example4_DisableOptimizer();
      break;
    case '5':
      example5_PerformanceComparison();
      break;
    case 'all':
      runExamples();
      break;
    default:
      console.log('Usage: node network-optimizer-example.js [1-5|all]');
  }
}
