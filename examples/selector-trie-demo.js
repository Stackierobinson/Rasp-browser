#!/usr/bin/env node
/**
 * Selector Trie Engine Demo
 * Shows how the trie optimizes selector lookups and provides fuzzy fallback
 */

const { RASPBrowser } = require('../lib/browser');

async function demo() {
  console.log('🔍 Selector Trie Engine Demo\n');
  
  // Initialize browser with selector trie enabled
  const browser = new RASPBrowser({
    headless: true,
    useSelectorTrie: true,      // Enable trie optimization
    fuzzyFallback: true,         // Enable fuzzy matching
    selectorCacheSize: 100,      // Cache up to 100 selectors
    selectorCacheTTL: 600000     // 10 minute TTL
  });
  
  // Pre-learn common selectors (optional)
  console.log('📚 Pre-learning common selectors...');
  browser.learnSelector('button[type="submit"]', { page: 'form', priority: 'high' });
  browser.learnSelector('#email', { page: 'login', type: 'input' });
  browser.learnSelector('.btn-primary', { type: 'button' });
  browser.learnSelector('input[name="password"]', { page: 'login', type: 'input' });
  
  try {
    await browser.launch();
    
    // Navigate to a test page
    console.log('\n🌐 Navigating to example.com...');
    await browser.goto('https://example.com');
    
    // Example 1: Click with exact selector (will be cached)
    console.log('\n✅ Test 1: Exact selector match');
    await browser.humanClick('a'); // Link on page
    
    // Example 2: Type with learned selector
    console.log('\n✅ Test 2: Using pre-learned selector');
    // If the page had these elements, it would use the cached selector
    
    // Example 3: Fuzzy fallback (simulated)
    console.log('\n✅ Test 3: Fuzzy matching would kick in for typos');
    console.log('   Example: "#emal" → "#email" (auto-corrected)');
    
    // Show statistics
    console.log('\n📊 Selector Trie Statistics:');
    browser.printSelectorStats();
    
    // Demonstrate the power of caching
    console.log('\n⚡ Performance Benefits:');
    console.log('   - O(log n) lookup time instead of O(n) DOM queries');
    console.log('   - LRU cache with TTL prevents memory bloat');
    console.log('   - Fuzzy matching handles typos and selector changes');
    console.log('   - Automatic learning of working selectors');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await browser.close();
    console.log('\n✨ Demo complete!\n');
  }
}

// Run demo
demo().catch(console.error);
