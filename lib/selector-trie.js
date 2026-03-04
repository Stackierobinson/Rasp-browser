#!/usr/bin/env node
/**
 * Selector Trie Engine for RASP Browser
 * Fast O(log n) selector lookup with fuzzy matching and LRU cache
 * Created: 2026-02-21 by Echo Stardust
 */

const { Logger } = require('./logger');
const logger = new Logger('selector-trie');

/**
 * Trie Node for selector storage
 */
class TrieNode {
  constructor(char = '') {
    this.char = char;
    this.children = new Map();
    this.isEndOfSelector = false;
    this.metadata = null; // Store selector metadata (element info, last used, etc.)
    this.frequency = 0; // Track how often this selector is used
  }
}

/**
 * LRU Cache with TTL support
 */
class LRUCache {
  constructor(maxSize = 100, ttlMs = 300000) { // Default: 100 items, 5 min TTL
    this.maxSize = maxSize;
    this.ttlMs = ttlMs;
    this.cache = new Map();
    this.accessOrder = [];
  }

  get(key) {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return null;
    }

    // Check TTL
    if (Date.now() - entry.timestamp > this.ttlMs) {
      this.delete(key);
      return null;
    }

    // Update access order (move to end = most recently used)
    const index = this.accessOrder.indexOf(key);
    if (index > -1) {
      this.accessOrder.splice(index, 1);
    }
    this.accessOrder.push(key);

    return entry.value;
  }

  set(key, value) {
    // Remove if exists
    if (this.cache.has(key)) {
      const index = this.accessOrder.indexOf(key);
      if (index > -1) {
        this.accessOrder.splice(index, 1);
      }
    }

    // Evict LRU if at capacity
    if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
      const lruKey = this.accessOrder.shift();
      this.cache.delete(lruKey);
      logger.log(`[LRU] Evicted: ${lruKey}`);
    }

    // Add new entry
    this.cache.set(key, {
      value,
      timestamp: Date.now()
    });
    this.accessOrder.push(key);
  }

  delete(key) {
    this.cache.delete(key);
    const index = this.accessOrder.indexOf(key);
    if (index > -1) {
      this.accessOrder.splice(index, 1);
    }
  }

  clear() {
    this.cache.clear();
    this.accessOrder = [];
  }

  size() {
    return this.cache.size;
  }

  // Prune expired entries
  prune() {
    const now = Date.now();
    const expired = [];

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > this.ttlMs) {
        expired.push(key);
      }
    }

    expired.forEach(key => this.delete(key));
    
    if (expired.length > 0) {
      logger.log(`[LRU] Pruned ${expired.length} expired entries`);
    }

    return expired.length;
  }
}

/**
 * Levenshtein distance calculator for fuzzy matching
 */
class FuzzyMatcher {
  /**
   * Calculate Levenshtein distance between two strings
   * @param {string} str1 
   * @param {string} str2 
   * @returns {number} Edit distance
   */
  static levenshteinDistance(str1, str2) {
    const len1 = str1.length;
    const len2 = str2.length;
    
    // Create 2D array
    const dp = Array(len1 + 1).fill(null).map(() => Array(len2 + 1).fill(0));
    
    // Initialize first row and column
    for (let i = 0; i <= len1; i++) {
      dp[i][0] = i;
    }
    for (let j = 0; j <= len2; j++) {
      dp[0][j] = j;
    }
    
    // Fill dp table
    for (let i = 1; i <= len1; i++) {
      for (let j = 1; j <= len2; j++) {
        if (str1[i - 1] === str2[j - 1]) {
          dp[i][j] = dp[i - 1][j - 1];
        } else {
          dp[i][j] = Math.min(
            dp[i - 1][j] + 1,      // Deletion
            dp[i][j - 1] + 1,      // Insertion
            dp[i - 1][j - 1] + 1   // Substitution
          );
        }
      }
    }
    
    return dp[len1][len2];
  }

  /**
   * Find fuzzy matches within threshold
   * @param {string} query 
   * @param {Array<string>} candidates 
   * @param {number} maxDistance Maximum allowed edit distance
   * @returns {Array<{selector: string, distance: number}>}
   */
  static findMatches(query, candidates, maxDistance = 3) {
    const matches = [];
    
    for (const candidate of candidates) {
      const distance = this.levenshteinDistance(query.toLowerCase(), candidate.toLowerCase());
      if (distance <= maxDistance) {
        matches.push({ selector: candidate, distance });
      }
    }
    
    // Sort by distance (closest first)
    matches.sort((a, b) => a.distance - b.distance);
    
    return matches;
  }

  /**
   * Calculate similarity score (0-1, higher is more similar)
   * @param {string} str1 
   * @param {string} str2 
   * @returns {number}
   */
  static similarity(str1, str2) {
    const maxLen = Math.max(str1.length, str2.length);
    if (maxLen === 0) return 1.0;
    
    const distance = this.levenshteinDistance(str1, str2);
    return 1 - (distance / maxLen);
  }
}

/**
 * Selector Trie Engine
 */
class SelectorTrie {
  constructor(options = {}) {
    this.root = new TrieNode();
    this.cache = new LRUCache(
      options.cacheSize || 100,
      options.cacheTTL || 300000
    );
    this.fuzzyThreshold = options.fuzzyThreshold || 3; // Max edit distance for fuzzy match
    this.allSelectors = []; // Track all selectors for fuzzy search
    
    // Stats
    this.stats = {
      insertions: 0,
      lookups: 0,
      cacheHits: 0,
      cacheMisses: 0,
      fuzzyMatches: 0
    };

    // Auto-prune cache every 5 minutes
    this.pruneInterval = setInterval(() => {
      this.cache.prune();
    }, 300000);
  }

  /**
   * Insert a selector into the trie
   * @param {string} selector 
   * @param {Object} metadata Optional metadata to store
   */
  insert(selector, metadata = null) {
    let node = this.root;
    
    for (const char of selector) {
      if (!node.children.has(char)) {
        node.children.set(char, new TrieNode(char));
      }
      node = node.children.get(char);
    }
    
    node.isEndOfSelector = true;
    node.metadata = metadata;
    node.frequency++;
    
    // Track for fuzzy matching
    if (!this.allSelectors.includes(selector)) {
      this.allSelectors.push(selector);
    }
    
    this.stats.insertions++;
    logger.log(`[Trie] Inserted: ${selector} (freq: ${node.frequency})`);
  }

  /**
   * Exact search in trie
   * @param {string} selector 
   * @returns {Object|null} Metadata if found
   */
  search(selector) {
    this.stats.lookups++;

    // Check cache first
    const cached = this.cache.get(selector);
    if (cached !== null) {
      this.stats.cacheHits++;
      logger.log(`[Trie] Cache hit: ${selector}`);
      return cached;
    }
    this.stats.cacheMisses++;

    // Trie search
    let node = this.root;
    
    for (const char of selector) {
      if (!node.children.has(char)) {
        return null;
      }
      node = node.children.get(char);
    }
    
    if (node.isEndOfSelector) {
      const result = {
        found: true,
        metadata: node.metadata,
        frequency: node.frequency
      };
      
      // Cache the result
      this.cache.set(selector, result);
      
      return result;
    }
    
    return null;
  }

  /**
   * Fuzzy search with Levenshtein distance
   * @param {string} selector 
   * @param {number} maxDistance Maximum edit distance (default: from options)
   * @returns {Array<Object>} Array of fuzzy matches
   */
  fuzzySearch(selector, maxDistance = null) {
    const threshold = maxDistance !== null ? maxDistance : this.fuzzyThreshold;
    
    // Check cache for fuzzy results
    const cacheKey = `fuzzy:${selector}:${threshold}`;
    const cached = this.cache.get(cacheKey);
    if (cached !== null) {
      this.stats.cacheHits++;
      return cached;
    }

    // Perform fuzzy match
    const matches = FuzzyMatcher.findMatches(selector, this.allSelectors, threshold);
    this.stats.fuzzyMatches++;
    
    // Enrich with metadata
    const enrichedMatches = matches.map(match => {
      const exactResult = this.search(match.selector);
      return {
        selector: match.selector,
        distance: match.distance,
        similarity: FuzzyMatcher.similarity(selector, match.selector),
        metadata: exactResult ? exactResult.metadata : null,
        frequency: exactResult ? exactResult.frequency : 0
      };
    });

    // Cache fuzzy results
    this.cache.set(cacheKey, enrichedMatches);
    
    logger.log(`[Trie] Fuzzy search: ${selector} -> ${enrichedMatches.length} matches`);
    
    return enrichedMatches;
  }

  /**
   * Get all selectors with a given prefix
   * @param {string} prefix 
   * @returns {Array<string>}
   */
  getWithPrefix(prefix) {
    const results = [];
    let node = this.root;
    
    // Navigate to prefix
    for (const char of prefix) {
      if (!node.children.has(char)) {
        return results;
      }
      node = node.children.get(char);
    }
    
    // DFS to collect all selectors with this prefix
    this._collectSelectors(node, prefix, results);
    
    return results;
  }

  /**
   * Helper: Collect all selectors from a node (DFS)
   * @private
   */
  _collectSelectors(node, currentPrefix, results) {
    if (node.isEndOfSelector) {
      results.push(currentPrefix);
    }
    
    for (const [char, childNode] of node.children.entries()) {
      this._collectSelectors(childNode, currentPrefix + char, results);
    }
  }

  /**
   * Delete a selector
   * @param {string} selector 
   * @returns {boolean} True if deleted
   */
  delete(selector) {
    const path = [];
    let node = this.root;
    
    // Navigate to selector, tracking path
    for (const char of selector) {
      if (!node.children.has(char)) {
        return false;
      }
      path.push({ node, char });
      node = node.children.get(char);
    }
    
    if (!node.isEndOfSelector) {
      return false;
    }
    
    // Mark as not end
    node.isEndOfSelector = false;
    node.metadata = null;
    
    // Remove from allSelectors
    const index = this.allSelectors.indexOf(selector);
    if (index > -1) {
      this.allSelectors.splice(index, 1);
    }
    
    // Clean up path if no children
    if (node.children.size === 0) {
      for (let i = path.length - 1; i >= 0; i--) {
        const { node: parentNode, char } = path[i];
        const childNode = parentNode.children.get(char);
        
        if (childNode.children.size === 0 && !childNode.isEndOfSelector) {
          parentNode.children.delete(char);
        } else {
          break;
        }
      }
    }
    
    // Invalidate cache
    this.cache.delete(selector);
    
    logger.log(`[Trie] Deleted: ${selector}`);
    return true;
  }

  /**
   * Clear all selectors
   */
  clear() {
    this.root = new TrieNode();
    this.cache.clear();
    this.allSelectors = [];
    this.stats = {
      insertions: 0,
      lookups: 0,
      cacheHits: 0,
      cacheMisses: 0,
      fuzzyMatches: 0
    };
    logger.log('[Trie] Cleared all data');
  }

  /**
   * Get trie statistics
   * @returns {Object}
   */
  getStats() {
    const cacheHitRate = this.stats.lookups > 0 
      ? (this.stats.cacheHits / this.stats.lookups * 100).toFixed(2)
      : '0.00';

    return {
      ...this.stats,
      cacheHitRate: `${cacheHitRate}%`,
      cacheSize: this.cache.size(),
      totalSelectors: this.allSelectors.length
    };
  }

  /**
   * Cleanup (call before destroying)
   */
  destroy() {
    if (this.pruneInterval) {
      clearInterval(this.pruneInterval);
    }
  }
}

module.exports = {
  SelectorTrie,
  LRUCache,
  FuzzyMatcher,
  TrieNode
};
