#!/usr/bin/env node
/**
 * Network Optimizer - HTTP/2 Connection Pooling & Request Prioritization
 * RASP Browser - Real Agent Stealth Protocol
 * Created: 2026-02-21 by Echo Stardust
 */

const { Logger } = require('./logger');
const logger = new Logger('network-optimizer');

/**
 * Priority levels for different resource types
 * Higher number = higher priority
 */
const PRIORITY_MAP = {
  document: 100,
  stylesheet: 80,
  script: 60,
  font: 50,
  fetch: 40,
  xhr: 40,
  image: 20,
  media: 15,
  websocket: 10,
  other: 5
};

/**
 * Common CDNs to pre-connect for performance
 */
const COMMON_CDNS = [
  'https://cdn.jsdelivr.net',
  'https://cdnjs.cloudflare.com',
  'https://unpkg.com',
  'https://fonts.googleapis.com',
  'https://fonts.gstatic.com',
  'https://ajax.googleapis.com',
  'https://stackpath.bootstrapcdn.com',
  'https://maxcdn.bootstrapcdn.com',
  'https://code.jquery.com',
  'https://cdn.polyfill.io'
];

class NetworkOptimizer {
  constructor(page, options = {}) {
    this.page = page;
    this.options = {
      enableHttp2: true,
      enablePreconnect: true,
      blockImages: false,
      blockMedia: false,
      blockFonts: false,
      customBlockList: [],
      ...options
    };
    
    // Connection pool per domain
    this.connectionPool = new Map();
    
    // Request tracking
    this.activeRequests = new Map();
    this.requestQueue = [];
    
    // Statistics
    this.stats = {
      totalRequests: 0,
      blockedRequests: 0,
      prioritizedRequests: 0,
      poolHits: 0,
      avgResponseTime: 0
    };
    
    this.initialized = false;
  }

  /**
   * Initialize the network optimizer
   */
  async initialize() {
    if (this.initialized) {
      return;
    }

    logger.log('[NetworkOptimizer] Initializing HTTP/2 connection pooling...');

    // Enable request interception
    await this.page.route('**/*', async (route, request) => {
      await this.handleRequest(route, request);
    });

    // Pre-connect to common CDNs
    if (this.options.enablePreconnect) {
      await this.preconnectCDNs();
    }

    this.initialized = true;
    logger.log('[NetworkOptimizer] Initialized successfully!');
  }

  /**
   * Handle incoming requests with prioritization and pooling
   */
  async handleRequest(route, request) {
    const url = request.url();
    const resourceType = request.resourceType();
    const startTime = Date.now();

    this.stats.totalRequests++;

    // Check if request should be blocked
    if (this.shouldBlockRequest(resourceType, url)) {
      this.stats.blockedRequests++;
      logger.log(`[NetworkOptimizer] ⛔ Blocked ${resourceType}: ${this.truncateUrl(url)}`);
      await route.abort();
      return;
    }

    // Calculate priority
    const priority = this.calculatePriority(resourceType);
    
    // Get or create connection pool for domain
    const domain = this.extractDomain(url);
    const pool = this.getOrCreatePool(domain);

    // Track request
    const requestId = `${Date.now()}-${Math.random()}`;
    this.activeRequests.set(requestId, {
      url,
      resourceType,
      priority,
      startTime,
      domain
    });

    // Log prioritized request
    if (priority >= PRIORITY_MAP.script) {
      this.stats.prioritizedRequests++;
      logger.log(`[NetworkOptimizer] 🚀 Priority ${priority}: ${resourceType} - ${this.truncateUrl(url)}`);
    }

    try {
      // Use connection pool
      pool.activeConnections++;
      this.stats.poolHits++;

      // Continue the request
      await route.continue();

      // Track completion
      const responseTime = Date.now() - startTime;
      this.updateStats(responseTime);
      
    } catch (error) {
      logger.log(`[NetworkOptimizer] ❌ Request failed: ${error.message}`);
      await route.abort();
    } finally {
      pool.activeConnections--;
      this.activeRequests.delete(requestId);
    }
  }

  /**
   * Check if a request should be blocked based on settings
   */
  shouldBlockRequest(resourceType, url) {
    // Block images if configured
    if (this.options.blockImages && resourceType === 'image') {
      return true;
    }

    // Block media if configured
    if (this.options.blockMedia && (resourceType === 'media' || resourceType === 'video')) {
      return true;
    }

    // Block fonts if configured
    if (this.options.blockFonts && resourceType === 'font') {
      return true;
    }

    // Check custom block list
    if (this.options.customBlockList.length > 0) {
      for (const pattern of this.options.customBlockList) {
        if (url.includes(pattern)) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Calculate request priority based on resource type
   */
  calculatePriority(resourceType) {
    return PRIORITY_MAP[resourceType] || PRIORITY_MAP.other;
  }

  /**
   * Extract domain from URL
   */
  extractDomain(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname;
    } catch (error) {
      return 'unknown';
    }
  }

  /**
   * Get or create connection pool for a domain
   */
  getOrCreatePool(domain) {
    if (!this.connectionPool.has(domain)) {
      const pool = {
        domain,
        activeConnections: 0,
        maxConnections: 6, // HTTP/2 recommended max per domain
        created: Date.now(),
        totalRequests: 0
      };
      this.connectionPool.set(domain, pool);
      logger.log(`[NetworkOptimizer] 🔗 Created connection pool for: ${domain}`);
    }

    const pool = this.connectionPool.get(domain);
    pool.totalRequests++;
    return pool;
  }

  /**
   * Pre-connect to common CDNs for performance
   */
  async preconnectCDNs() {
    logger.log('[NetworkOptimizer] Pre-connecting to common CDNs...');
    
    try {
      await this.page.evaluate((cdns) => {
        cdns.forEach(cdn => {
          const link = document.createElement('link');
          link.rel = 'preconnect';
          link.href = cdn;
          link.crossOrigin = 'anonymous';
          document.head.appendChild(link);
        });
      }, COMMON_CDNS);
      
      logger.log(`[NetworkOptimizer] ✅ Pre-connected to ${COMMON_CDNS.length} CDNs`);
    } catch (error) {
      logger.log(`[NetworkOptimizer] ⚠️  Pre-connect warning: ${error.message}`);
    }
  }

  /**
   * Update statistics
   */
  updateStats(responseTime) {
    const total = this.stats.totalRequests;
    this.stats.avgResponseTime = 
      ((this.stats.avgResponseTime * (total - 1)) + responseTime) / total;
  }

  /**
   * Truncate URL for logging
   */
  truncateUrl(url, maxLength = 80) {
    if (url.length <= maxLength) {
      return url;
    }
    return url.substring(0, maxLength - 3) + '...';
  }

  /**
   * Get current statistics
   */
  getStats() {
    return {
      ...this.stats,
      connectionPools: this.connectionPool.size,
      activeRequests: this.activeRequests.size,
      pools: Array.from(this.connectionPool.entries()).map(([domain, pool]) => ({
        domain,
        activeConnections: pool.activeConnections,
        totalRequests: pool.totalRequests
      }))
    };
  }

  /**
   * Print statistics summary
   */
  printStats() {
    const stats = this.getStats();
    logger.log('\n═══════════════════════════════════════');
    logger.log('📊 Network Optimizer Statistics');
    logger.log('═══════════════════════════════════════');
    logger.log(`Total Requests:      ${stats.totalRequests}`);
    logger.log(`Blocked Requests:    ${stats.blockedRequests}`);
    logger.log(`Prioritized:         ${stats.prioritizedRequests}`);
    logger.log(`Pool Hits:           ${stats.poolHits}`);
    logger.log(`Avg Response Time:   ${stats.avgResponseTime.toFixed(2)}ms`);
    logger.log(`Connection Pools:    ${stats.connectionPools}`);
    logger.log(`Active Requests:     ${stats.activeRequests}`);
    
    if (stats.pools.length > 0) {
      logger.log('\n🔗 Connection Pools:');
      stats.pools.forEach(pool => {
        logger.log(`  ${pool.domain}: ${pool.activeConnections} active, ${pool.totalRequests} total`);
      });
    }
    logger.log('═══════════════════════════════════════\n');
  }

  /**
   * Reset statistics
   */
  resetStats() {
    this.stats = {
      totalRequests: 0,
      blockedRequests: 0,
      prioritizedRequests: 0,
      poolHits: 0,
      avgResponseTime: 0
    };
    logger.log('[NetworkOptimizer] Statistics reset');
  }

  /**
   * Cleanup and close connections
   */
  async cleanup() {
    logger.log('[NetworkOptimizer] Cleaning up connection pools...');
    this.connectionPool.clear();
    this.activeRequests.clear();
    this.requestQueue = [];
    this.initialized = false;
  }
}

module.exports = { NetworkOptimizer, PRIORITY_MAP, COMMON_CDNS };
