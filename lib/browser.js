#!/usr/bin/env node
/**
 * RASP Browser - Real Agent Stealth Protocol
 * Undetectable browser automation using Patchright
 * Created: 2026-02-21 by Echo Stardust
 */

const { Logger } = require('./logger');
const logger = new Logger('browser.js');

const { chromium } = require('patchright');
const { typeRealistic, moveMouseRealistic, getFittsLawDelay } = require('./human-behavior');
const { FingerprintPro } = require('./fingerprint-pro');
const { NetworkOptimizer } = require('./network-optimizer');
const { SelectorTrie } = require('./selector-trie');

class RASPBrowser {
  constructor(options = {}) {
    this.options = {
      headless: true, // Headless mode (can still pass detection with proper setup)
      viewport: { width: 1920, height: 1080 },
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      locale: 'en-US',
      timezoneId: 'America/New_York',
      proxy: null, // Format: { server: 'http://proxy:port', username: 'user', password: 'pass' }
      // Network optimizer options
      enableNetworkOptimizer: true,
      blockImages: false,
      blockMedia: false,
      blockFonts: false,
      customBlockList: [],
      // Selector trie options
      useSelectorTrie: true,
      fuzzyFallback: true,
      selectorCacheSize: 200,
      selectorCacheTTL: 600000, // 10 minutes
      ...options
    };
    this.browser = null;
    this.context = null;
    this.page = null;
    this.networkOptimizer = null;
    this.fingerprint = new FingerprintPro(options.fingerprintSeed || null);
    
    // Initialize selector trie for optimized selector lookups
    if (this.options.useSelectorTrie) {
      this.selectorTrie = new SelectorTrie({
        cacheSize: this.options.selectorCacheSize,
        cacheTTL: this.options.selectorCacheTTL,
        fuzzyThreshold: 2
      });
      logger.log('[RASP] Selector trie engine initialized');
    }
  }

  async launch() {
    logger.log('[RASP] Launching undetected browser...');
    
    this.browser = await chromium.launch({
      headless: this.options.headless,
      args: [
        '--disable-blink-features=AutomationControlled',
        '--disable-dev-shm-usage',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-web-security',
        '--disable-features=IsolateOrigins,site-per-process'
      ]
    });

    const contextOptions = {
      viewport: this.options.viewport,
      userAgent: this.options.userAgent,
      locale: this.options.locale,
      timezoneId: this.options.timezoneId,
      permissions: ['geolocation', 'notifications']
    };

    // Add proxy if provided
    if (this.options.proxy) {
      contextOptions.proxy = this.options.proxy;
      logger.log(`[RASP] Using proxy: ${this.options.proxy.server}`);
    }

    this.context = await this.browser.newContext(contextOptions);

    // Anti-detection scripts
    await this.context.addInitScript(() => {
      Object.defineProperty(navigator, 'webdriver', {
        get: () => false
      });

      if (!window.chrome) {
        window.chrome = { runtime: {} };
      }

      Object.defineProperty(navigator, 'plugins', {
        get: () => [
          { description: 'Portable Document Format', filename: 'internal-pdf-viewer', length: 1, name: 'Chrome PDF Plugin' }
        ]
      });

      Object.defineProperty(navigator, 'languages', {
        get: () => ['en-US', 'en']
      });
    });

    // Apply advanced fingerprint protection
    await this.fingerprint.applyToContext(this.context);

    this.page = await this.context.newPage();
    
    // Initialize network optimizer
    if (this.options.enableNetworkOptimizer) {
      this.networkOptimizer = new NetworkOptimizer(this.page, {
        blockImages: this.options.blockImages,
        blockMedia: this.options.blockMedia,
        blockFonts: this.options.blockFonts,
        customBlockList: this.options.customBlockList
      });
      await this.networkOptimizer.initialize();
    }
    
    logger.log('[RASP] Browser ready!');
    
    return this.page;
  }

  async goto(url) {
    logger.log(`[RASP] Navigating to: ${url}`);
    await this.page.goto(url, { 
      waitUntil: 'domcontentloaded',
      timeout: 60000 
    });
    await this.randomWait(1000, 2000);
  }

  async humanType(selector, text) {
    logger.log(`[RASP] Typing into ${selector}: ${text.substring(0, 20)}...`);
    
    // Optimize selector with trie engine
    const optimizedSelector = await this._optimizeSelector(selector);
    
    // Click to focus the element
    await this.page.click(optimizedSelector);
    
    // Small pause after clicking (thinking time)
    const thinkingDelay = 150 + Math.random() * 300;
    await this.page.waitForTimeout(thinkingDelay);
    
    // Type with realistic neuromotor behavior
    await typeRealistic(this.page, text);
  }

  async humanClick(selector) {
    logger.log(`[RASP] Clicking: ${selector}`);
    
    // Optimize selector with trie engine
    const optimizedSelector = await this._optimizeSelector(selector);
    
    // Get element position and size
    const element = await this.page.locator(optimizedSelector).boundingBox();
    
    if (!element) {
      logger.log(`[RASP] Warning: Element ${optimizedSelector} not found or not visible`);
      await this.page.click(optimizedSelector); // Fallback
      return;
    }
    
    // Calculate center of element
    const targetX = element.x + element.width / 2;
    const targetY = element.y + element.height / 2;
    
    // Move mouse with realistic Bezier curve trajectory
    await moveMouseRealistic(this.page, { x: targetX, y: targetY });
    
    // Small pause before clicking (hand settling time)
    const settleDelay = 50 + Math.random() * 100;
    await this.page.waitForTimeout(settleDelay);
    
    // Click
    await this.page.click(optimizedSelector);
    
    // Post-click delay (based on Fitts's Law for next action preparation)
    const postClickDelay = getFittsLawDelay(100, 50); // Assume short distance to next action
    await this.page.waitForTimeout(postClickDelay);
  }

  async randomWait(min, max) {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    await this.page.waitForTimeout(delay);
  }

  async screenshot(path) {
    logger.log(`[RASP] Screenshot: ${path}`);
    await this.page.screenshot({ path, fullPage: true });
  }

  async content() {
    return await this.page.content();
  }

  async getNetworkStats() {
    if (this.networkOptimizer) {
      return this.networkOptimizer.getStats();
    }
    return null;
  }

  printNetworkStats() {
    if (this.networkOptimizer) {
      this.networkOptimizer.printStats();
    } else {
      logger.log('[RASP] Network optimizer not enabled');
    }
  }

  /**
   * Optimize selector lookup using trie engine
   * Attempts exact match, then fuzzy fallback if enabled
   * @param {string} selector 
   * @returns {string} Optimized selector
   */
  async _optimizeSelector(selector) {
    if (!this.selectorTrie) {
      return selector;
    }

    // Check if selector is already in trie
    const cached = this.selectorTrie.search(selector);
    if (cached) {
      logger.log(`[Trie] Using cached selector: ${selector}`);
      return selector;
    }

    // Try to find element with original selector
    try {
      const element = await this.page.$(selector);
      if (element) {
        // Selector works! Cache it with metadata
        const boundingBox = await element.boundingBox();
        this.selectorTrie.insert(selector, {
          type: 'verified',
          timestamp: Date.now(),
          boundingBox
        });
        return selector;
      }
    } catch (error) {
      logger.log(`[Trie] Selector failed: ${selector}, trying fuzzy match...`);
    }

    // Fuzzy fallback
    if (this.options.fuzzyFallback) {
      const fuzzyMatches = this.selectorTrie.fuzzySearch(selector);
      if (fuzzyMatches.length > 0) {
        const bestMatch = fuzzyMatches[0];
        logger.log(`[Trie] Fuzzy match: ${selector} -> ${bestMatch.selector} (similarity: ${bestMatch.similarity.toFixed(2)})`);
        return bestMatch.selector;
      }
    }

    // No match found, learn this selector for future use
    this.selectorTrie.insert(selector, {
      type: 'unverified',
      timestamp: Date.now()
    });

    return selector;
  }

  /**
   * Learn a selector by caching it in the trie
   * @param {string} selector 
   * @param {Object} metadata Optional metadata
   */
  learnSelector(selector, metadata = {}) {
    if (this.selectorTrie) {
      this.selectorTrie.insert(selector, {
        ...metadata,
        type: 'manual',
        timestamp: Date.now()
      });
      logger.log(`[Trie] Learned selector: ${selector}`);
    }
  }

  /**
   * Get selector trie statistics
   * @returns {Object|null}
   */
  getSelectorStats() {
    return this.selectorTrie ? this.selectorTrie.getStats() : null;
  }

  /**
   * Print selector trie statistics
   */
  printSelectorStats() {
    if (this.selectorTrie) {
      const stats = this.selectorTrie.getStats();
      logger.log('[Trie Stats]', stats);
    } else {
      logger.log('[RASP] Selector trie not enabled');
    }
  }

  async close() {
    logger.log('[RASP] Closing browser...');
    
    // Print stats before closing
    if (this.networkOptimizer) {
      this.networkOptimizer.printStats();
      await this.networkOptimizer.cleanup();
    }
    
    if (this.selectorTrie) {
      this.printSelectorStats();
      this.selectorTrie.destroy();
    }
    
    if (this.browser) {
      await this.browser.close();
    }
  }
}

module.exports = { RASPBrowser };
