# Selector Trie Engine

## Overview

The Selector Trie Engine is a high-performance selector optimization system for RASP Browser that provides:

- **O(log n) lookup time** using a trie data structure
- **LRU cache with TTL** to optimize repeated selector queries
- **Fuzzy matching** with Levenshtein distance for typo tolerance
- **Automatic learning** of working selectors

## Architecture

### Components

1. **TrieNode** - Building block of the trie data structure
   - Stores character, children map, metadata, and usage frequency
   
2. **SelectorTrie** - Main trie engine
   - Insert, search, delete operations
   - Prefix matching
   - Fuzzy search with Levenshtein distance
   
3. **LRUCache** - Least Recently Used cache with TTL
   - Configurable size and TTL
   - Automatic eviction and pruning
   
4. **FuzzyMatcher** - Fuzzy string matching
   - Levenshtein distance calculation
   - Similarity scoring
   - Candidate ranking

## Usage

### Basic Usage

```javascript
const { RASPBrowser } = require('./lib/browser');

const browser = new RASPBrowser({
  useSelectorTrie: true,      // Enable selector trie (default: true)
  fuzzyFallback: true,         // Enable fuzzy matching (default: true)
  selectorCacheSize: 200,      // Max cached selectors (default: 200)
  selectorCacheTTL: 600000     // Cache TTL in ms (default: 10min)
});

await browser.launch();
```

### Pre-learning Selectors

```javascript
// Learn selectors before using them
browser.learnSelector('#submit-button', { 
  page: 'login',
  type: 'button',
  priority: 'high'
});

browser.learnSelector('input[type="email"]', {
  page: 'login',
  type: 'input'
});
```

### Automatic Learning

The trie automatically learns selectors when they're used:

```javascript
// First use: selector is verified and cached
await browser.humanClick('#login-button');

// Second use: instant lookup from cache
await browser.humanClick('#login-button');
```

### Fuzzy Matching

When a selector fails, fuzzy matching finds similar selectors:

```javascript
// Typo in selector
await browser.humanClick('#submitt-button'); // Extra 't'

// Trie finds closest match
// → #submit-button (distance: 1, similarity: 0.93)
```

### Getting Statistics

```javascript
// Get selector trie stats
const stats = browser.getSelectorStats();
console.log(stats);
// {
//   insertions: 25,
//   lookups: 100,
//   cacheHits: 75,
//   cacheMisses: 25,
//   fuzzyMatches: 3,
//   cacheHitRate: '75.00%',
//   cacheSize: 25,
//   totalSelectors: 25
// }

// Print stats to console
browser.printSelectorStats();
```

## API Reference

### SelectorTrie

#### Constructor

```javascript
new SelectorTrie(options)
```

**Options:**
- `cacheSize` (number): Max LRU cache size (default: 100)
- `cacheTTL` (number): Cache TTL in milliseconds (default: 300000)
- `fuzzyThreshold` (number): Max edit distance for fuzzy match (default: 3)

#### Methods

##### insert(selector, metadata)
Insert a selector into the trie with optional metadata.

```javascript
trie.insert('#my-button', { type: 'id', page: 'home' });
```

##### search(selector)
Exact search for a selector. Returns metadata if found, null otherwise.

```javascript
const result = trie.search('#my-button');
// { found: true, metadata: {...}, frequency: 5 }
```

##### fuzzySearch(selector, maxDistance)
Fuzzy search with Levenshtein distance.

```javascript
const matches = trie.fuzzySearch('#my-buton', 2);
// [
//   { selector: '#my-button', distance: 1, similarity: 0.90, ... }
// ]
```

##### getWithPrefix(prefix)
Get all selectors with a given prefix.

```javascript
const selectors = trie.getWithPrefix('#login-');
// ['#login-button', '#login-form', '#login-email']
```

##### delete(selector)
Remove a selector from the trie.

```javascript
trie.delete('#old-selector');
```

##### clear()
Clear all selectors and cache.

```javascript
trie.clear();
```

##### getStats()
Get statistics about trie performance.

```javascript
const stats = trie.getStats();
```

##### destroy()
Cleanup resources (stop auto-prune interval).

```javascript
trie.destroy();
```

### LRUCache

#### Constructor

```javascript
new LRUCache(maxSize, ttlMs)
```

#### Methods

##### get(key)
Get value from cache. Returns null if expired or not found.

##### set(key, value)
Set value in cache. Evicts LRU if at capacity.

##### delete(key)
Remove entry from cache.

##### clear()
Clear all entries.

##### prune()
Remove expired entries.

##### size()
Get current cache size.

### FuzzyMatcher

#### Static Methods

##### levenshteinDistance(str1, str2)
Calculate edit distance between two strings.

```javascript
FuzzyMatcher.levenshteinDistance('kitten', 'sitting'); // 3
```

##### similarity(str1, str2)
Calculate similarity score (0-1, higher is more similar).

```javascript
FuzzyMatcher.similarity('hello', 'helo'); // 0.80
```

##### findMatches(query, candidates, maxDistance)
Find fuzzy matches within distance threshold.

```javascript
const matches = FuzzyMatcher.findMatches(
  '#submit-btn',
  ['#submit-button', '#cancel-button'],
  2
);
```

## Performance

### Benchmarks

Tested with 1000 selectors:

- **Insert**: ~7ms (0.007ms per selector)
- **Search**: ~5ms (0.005ms per selector)
- **Fuzzy search**: ~2.7ms per query (with 1000 candidates)

### Complexity

- **Insert**: O(m) where m = selector length
- **Search**: O(m) where m = selector length
- **Fuzzy search**: O(n*m*k) where n = candidates, m = selector length, k = max distance
- **Cache lookup**: O(1)

### Cache Hit Rate

Typical cache hit rates:
- 60-80% for repeated selectors
- 90%+ for pre-learned selectors
- Near 100% in production scenarios with stable pages

## Best Practices

### 1. Pre-learn Common Selectors

```javascript
// Learn selectors before automation
browser.learnSelector('#email', { ... });
browser.learnSelector('#password', { ... });
browser.learnSelector('button[type="submit"]', { ... });
```

### 2. Use Descriptive Metadata

```javascript
browser.learnSelector('#main-nav', {
  page: 'home',
  type: 'navigation',
  priority: 'high',
  lastUpdated: Date.now()
});
```

### 3. Monitor Statistics

```javascript
// Periodically check performance
setInterval(() => {
  const stats = browser.getSelectorStats();
  console.log(`Cache hit rate: ${stats.cacheHitRate}`);
}, 60000);
```

### 4. Set Appropriate TTL

```javascript
// Short-lived pages: shorter TTL
const browser = new RASPBrowser({ selectorCacheTTL: 60000 }); // 1 min

// Stable pages: longer TTL
const browser = new RASPBrowser({ selectorCacheTTL: 3600000 }); // 1 hour
```

### 5. Disable for Dynamic Content

```javascript
// Disable for highly dynamic pages
const browser = new RASPBrowser({
  useSelectorTrie: false,  // Disable trie for dynamic content
  fuzzyFallback: false
});
```

## Integration with RASP Browser

The selector trie is automatically integrated into all selector-based methods:

- `humanClick(selector)` → Uses optimized selector
- `humanType(selector, text)` → Uses optimized selector
- Any custom method using selectors → Benefits from trie

### Optimization Flow

1. **Lookup**: Check trie cache for exact match
2. **Verify**: If not cached, try selector on page
3. **Learn**: If successful, cache selector + metadata
4. **Fuzzy**: If failed and fuzzy enabled, find similar selectors
5. **Fallback**: Use best fuzzy match or original selector

## Debugging

### Enable Logging

The trie uses the RASP Logger. Logs show:
- Cache hits/misses
- Fuzzy matches
- Evictions
- Performance stats

```javascript
// Logs appear in console:
[Trie] Inserted: #login-button (freq: 1)
[Trie] Cache hit: #login-button
[Trie] Fuzzy match: #submitt-button -> #submit-button (similarity: 0.93)
[LRU] Evicted: #old-selector
[LRU] Pruned 5 expired entries
```

### Common Issues

**Issue**: Cache hit rate is 0%
**Solution**: Ensure selectors are consistent. Dynamic selectors (with IDs/timestamps) won't cache well.

**Issue**: Fuzzy matching too aggressive
**Solution**: Reduce `fuzzyThreshold` (default: 2)

```javascript
const trie = new SelectorTrie({ fuzzyThreshold: 1 }); // Stricter
```

**Issue**: Memory usage growing
**Solution**: Reduce `cacheSize` or `cacheTTL`

```javascript
const browser = new RASPBrowser({
  selectorCacheSize: 50,    // Smaller cache
  selectorCacheTTL: 60000   // Shorter TTL
});
```

## Examples

See:
- `/examples/selector-trie-demo.js` - Full demo
- `/test-selector-trie.js` - Comprehensive test suite

## License

Part of RASP Browser - Real Agent Stealth Protocol
Created by Echo Stardust, 2026-02-21
