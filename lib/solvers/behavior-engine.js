/**
 * Human Behavior Simulation Engine
 * Generates realistic human-like interactions for CAPTCHA bypass
 */

class BehaviorEngine {
  constructor(options = {}) {
    this.options = {
      speedFactor: options.speedFactor || 1.0, // 1.0 = normal human speed
      randomness: options.randomness || 0.3,   // 0.0-1.0 randomness level
      debug: options.debug || false,
      ...options
    };
  }

  /**
   * Generate human-like mouse movement path
   * Uses Bezier curves for natural motion
   */
  generateMousePath(startX, startY, endX, endY, steps = 20) {
    const path = [];
    
    // Add random control points for Bezier curve
    const controlPoints = this.generateControlPoints(
      startX, startY, 
      endX, endY
    );
    
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const point = this.bezierPoint(
        startX, startY,
        controlPoints.x1, controlPoints.y1,
        controlPoints.x2, controlPoints.y2,
        endX, endY,
        t
      );
      
      // Add micro-jitter for realism
      point.x += (Math.random() - 0.5) * 2;
      point.y += (Math.random() - 0.5) * 2;
      
      path.push(point);
    }
    
    return path;
  }

  /**
   * Generate random control points for curved path
   */
  generateControlPoints(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    
    const randomFactor = this.options.randomness;
    
    return {
      x1: x1 + dx * 0.3 + (Math.random() - 0.5) * Math.abs(dx) * randomFactor,
      y1: y1 + dy * 0.3 + (Math.random() - 0.5) * Math.abs(dy) * randomFactor,
      x2: x1 + dx * 0.7 + (Math.random() - 0.5) * Math.abs(dx) * randomFactor,
      y2: y1 + dy * 0.7 + (Math.random() - 0.5) * Math.abs(dy) * randomFactor
    };
  }

  /**
   * Calculate point on cubic Bezier curve
   */
  bezierPoint(x0, y0, x1, y1, x2, y2, x3, y3, t) {
    const mt = 1 - t;
    const mt2 = mt * mt;
    const mt3 = mt2 * mt;
    const t2 = t * t;
    const t3 = t2 * t;
    
    return {
      x: mt3 * x0 + 3 * mt2 * t * x1 + 3 * mt * t2 * x2 + t3 * x3,
      y: mt3 * y0 + 3 * mt2 * t * y1 + 3 * mt * t2 * y2 + t3 * y3
    };
  }

  /**
   * Generate realistic typing pattern
   * Returns array of {char, delay} objects
   */
  generateTypingPattern(text) {
    const pattern = [];
    const baseDelay = 100 / this.options.speedFactor;
    
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      
      // Variable delay based on character
      let delay = baseDelay;
      
      // Slower for special characters
      if (/[^a-zA-Z0-9]/.test(char)) {
        delay *= 1.5;
      }
      
      // Occasional longer pauses (thinking)
      if (Math.random() < 0.1) {
        delay *= 2.5;
      }
      
      // Add randomness
      delay += (Math.random() - 0.5) * baseDelay * 0.5;
      
      pattern.push({
        char,
        delay: Math.round(delay)
      });
    }
    
    return pattern;
  }

  /**
   * Generate realistic scroll behavior
   */
  generateScrollPattern(distance, duration) {
    const steps = Math.ceil(duration / 50); // ~20fps
    const pattern = [];
    
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      // Ease-in-out for natural deceleration
      const eased = this.easeInOutQuad(t);
      const delta = distance * eased;
      
      pattern.push({
        position: delta,
        delay: 50
      });
    }
    
    return pattern;
  }

  /**
   * Easing function for natural motion
   */
  easeInOutQuad(t) {
    return t < 0.5 
      ? 2 * t * t 
      : -1 + (4 - 2 * t) * t;
  }

  /**
   * Generate random pause duration
   * Simulates human thinking/reading time
   */
  generatePauseDuration(min = 500, max = 2000) {
    // Use exponential distribution for more realistic pauses
    const lambda = 1 / ((min + max) / 2);
    let pause = -Math.log(1 - Math.random()) / lambda;
    
    // Clamp to min/max
    pause = Math.max(min, Math.min(max, pause));
    
    return Math.round(pause);
  }

  /**
   * Determine if action should include hesitation
   */
  shouldHesitate() {
    return Math.random() < 0.15; // 15% chance
  }

  /**
   * Generate hesitation pattern
   */
  generateHesitation() {
    return {
      backtrack: Math.random() < 0.5, // Sometimes move back slightly
      duration: this.randomInt(200, 600),
      distance: this.randomInt(5, 20)
    };
  }

  /**
   * Calculate human-like click duration
   */
  getClickDuration() {
    // Humans typically hold click for 50-150ms
    return this.randomInt(50, 150);
  }

  /**
   * Generate realistic viewport scrolling behavior
   */
  generateViewportExploration(width, height, duration = 10000) {
    const actions = [];
    const actionCount = Math.floor(duration / 2000); // ~2s per action
    
    for (let i = 0; i < actionCount; i++) {
      const actionType = this.pickRandom([
        'scroll',
        'hover',
        'read',
        'micro-movement'
      ]);
      
      switch (actionType) {
        case 'scroll':
          actions.push({
            type: 'scroll',
            distance: this.randomInt(-300, 300),
            duration: this.randomInt(400, 800)
          });
          break;
          
        case 'hover':
          actions.push({
            type: 'hover',
            x: this.randomInt(100, width - 100),
            y: this.randomInt(100, height - 100),
            duration: this.randomInt(500, 1500)
          });
          break;
          
        case 'read':
          actions.push({
            type: 'pause',
            duration: this.generatePauseDuration(1000, 3000)
          });
          break;
          
        case 'micro-movement':
          actions.push({
            type: 'micro-move',
            distance: this.randomInt(10, 50)
          });
          break;
      }
    }
    
    return actions;
  }

  /**
   * Utility: Random integer
   */
  randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /**
   * Utility: Pick random item
   */
  pickRandom(array) {
    return array[Math.floor(Math.random() * array.length)];
  }

  /**
   * Debug logging
   */
  log(...args) {
    if (this.options.debug) {
      console.log('[Behavior Engine]', ...args);
    }
  }
}

/**
 * Behavioral patterns library
 */
const BehaviorPatterns = {
  // Common browsing patterns
  browsing: {
    'casual-reader': {
      scrollSpeed: 0.7,
      pauseFrequency: 0.3,
      readingTime: 'long',
      mouseMovement: 'minimal'
    },
    'quick-scanner': {
      scrollSpeed: 1.5,
      pauseFrequency: 0.1,
      readingTime: 'short',
      mouseMovement: 'frequent'
    },
    'focused-user': {
      scrollSpeed: 1.0,
      pauseFrequency: 0.2,
      readingTime: 'medium',
      mouseMovement: 'targeted'
    }
  },
  
  // Form filling patterns
  forms: {
    'careful': {
      typingSpeed: 0.8,
      pauseBetweenFields: 'long',
      backspaceFrequency: 0.15,
      fieldReview: true
    },
    'confident': {
      typingSpeed: 1.3,
      pauseBetweenFields: 'short',
      backspaceFrequency: 0.05,
      fieldReview: false
    }
  },
  
  // CAPTCHA interaction patterns
  captcha: {
    'first-time': {
      approachSpeed: 0.8,
      hesitation: 'high',
      clickDuration: 'medium',
      postClickPause: 'long'
    },
    'experienced': {
      approachSpeed: 1.2,
      hesitation: 'low',
      clickDuration: 'short',
      postClickPause: 'medium'
    }
  }
};

module.exports = {
  BehaviorEngine,
  BehaviorPatterns
};
