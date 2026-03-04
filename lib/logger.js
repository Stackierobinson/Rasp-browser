/**
 * RASP Browser Logger
 * Conditional logging based on DEBUG environment variable
 */

const DEBUG = process.env.DEBUG === 'true' || process.env.RASP_DEBUG === 'true';

class Logger {
  constructor(namespace = 'RASP') {
    this.namespace = namespace;
  }

  log(...args) {
    if (DEBUG) {
      console.log(`[${this.namespace}]`, ...args);
    }
  }

  error(...args) {
    // Always log errors
    console.error(`[${this.namespace}]`, ...args);
  }

  warn(...args) {
    if (DEBUG) {
      console.warn(`[${this.namespace}]`, ...args);
    }
  }

  debug(...args) {
    if (DEBUG) {
      console.debug(`[${this.namespace}]`, ...args);
    }
  }

  info(...args) {
    if (DEBUG) {
      console.info(`[${this.namespace}]`, ...args);
    }
  }
}

module.exports = { Logger, DEBUG };
