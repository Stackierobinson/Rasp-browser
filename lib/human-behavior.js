/**
 * RASP Browser - Neuromotor Behavior Model
 * Realistic human-like typing and mouse movements
 * 
 * Based on research:
 * - Card, S. K., English, W. K., & Burr, B. J. (1978). Fitts's Law
 * - Salthouse, T. A. (1986). Perceptual, cognitive, and motoric aspects of transcription typing
 * - MacKenzie, I. S., & Buxton, W. (1992). Extending Fitts's law to two-dimensional tasks
 */

const { Logger } = require('./logger');
const logger = new Logger('human-behavior');

/**
 * Generate random value from Gamma distribution
 * Used for realistic keystroke timing variation
 * 
 * @param {number} shape - Shape parameter (k), controls distribution shape
 * @param {number} scale - Scale parameter (θ), controls distribution spread
 * @returns {number} Random value from Gamma distribution
 */
function gammaRandom(shape, scale) {
  // Using Marsaglia and Tsang's method (2000)
  if (shape < 1) {
    // For shape < 1, use rejection method
    const u = Math.random();
    return gammaRandom(1 + shape, scale) * Math.pow(u, 1 / shape);
  }

  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);

  while (true) {
    let x, v;
    do {
      x = randomNormal(0, 1);
      v = 1 + c * x;
    } while (v <= 0);

    v = v * v * v;
    const u = Math.random();
    const x2 = x * x;

    if (u < 1 - 0.0331 * x2 * x2) {
      return d * v * scale;
    }

    if (Math.log(u) < 0.5 * x2 + d * (1 - v + Math.log(v))) {
      return d * v * scale;
    }
  }
}

/**
 * Generate random value from normal distribution (Box-Muller transform)
 * 
 * @param {number} mean - Mean of distribution
 * @param {number} stdDev - Standard deviation
 * @returns {number} Random value from normal distribution
 */
function randomNormal(mean, stdDev) {
  const u1 = Math.random();
  const u2 = Math.random();
  const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return z0 * stdDev + mean;
}

/**
 * Get realistic keystroke delay using Gamma distribution
 * Average typing speed: 40-60 WPM (200-300ms per character)
 * 
 * @param {string} char - Character being typed
 * @param {string} prevChar - Previous character (for digraph effects)
 * @returns {number} Delay in milliseconds
 */
function getKeystrokeDelay(char, prevChar = '') {
  // Base parameters for Gamma distribution
  // Shape ~2-3 gives realistic right-skewed distribution
  const shape = 2.5;
  const scale = 40; // Base scale for ~100ms mean
  
  let baseDelay = gammaRandom(shape, scale);
  
  // Digraph effects (certain character pairs are slower/faster)
  const difficultPairs = ['th', 'ch', 'qu', 'ck', 'ng', 'ph'];
  const easyPairs = ['er', 'in', 'an', 'ed', 'es'];
  const pair = prevChar.toLowerCase() + char.toLowerCase();
  
  if (difficultPairs.includes(pair)) {
    baseDelay *= 1.3; // 30% slower for difficult pairs
  } else if (easyPairs.includes(pair)) {
    baseDelay *= 0.85; // 15% faster for easy pairs
  }
  
  // Special characters are slower
  if (!/[a-zA-Z0-9\s]/.test(char)) {
    baseDelay *= 1.5;
  }
  
  // Capital letters require shift key (slower)
  if (char !== char.toLowerCase() && char !== char.toUpperCase()) {
    // Not applicable (non-letter)
  } else if (char === char.toUpperCase() && /[A-Z]/.test(char)) {
    baseDelay *= 1.2;
  }
  
  // Add small random variation (±20%)
  const variation = 0.8 + Math.random() * 0.4;
  
  return Math.max(30, baseDelay * variation); // Minimum 30ms
}

/**
 * Calculate click timing using Fitts's Law
 * MT = a + b * log2(D/W + 1)
 * 
 * Where:
 * - MT = Movement Time
 * - D = Distance to target
 * - W = Width of target
 * - a = baseline time (~50-100ms)
 * - b = coefficient (~100-150ms)
 * 
 * @param {number} distance - Distance to target (pixels)
 * @param {number} targetWidth - Width of target (pixels)
 * @returns {number} Movement time in milliseconds
 */
function getFittsLawDelay(distance, targetWidth) {
  const a = 50 + Math.random() * 50;  // 50-100ms baseline
  const b = 100 + Math.random() * 50; // 100-150ms coefficient
  
  // Index of Difficulty (ID)
  const indexOfDifficulty = Math.log2(distance / targetWidth + 1);
  
  // Movement time
  const movementTime = a + b * indexOfDifficulty;
  
  // Add small random variation
  const variation = 0.9 + Math.random() * 0.2;
  
  return Math.max(100, movementTime * variation);
}

/**
 * Generate Bezier curve points for smooth mouse movement
 * Uses cubic Bezier curve for natural-looking trajectory
 * 
 * @param {Object} start - Start position {x, y}
 * @param {Object} end - End position {x, y}
 * @param {number} steps - Number of interpolation steps
 * @returns {Array} Array of {x, y} positions
 */
function generateBezierPath(start, end, steps = 20) {
  const path = [];
  
  // Generate control points for natural curve
  // Control points create the arc of movement
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  
  // Add random offset to control points for variation
  const cp1x = start.x + dx * 0.25 + (Math.random() - 0.5) * Math.abs(dx) * 0.2;
  const cp1y = start.y + dy * 0.25 + (Math.random() - 0.5) * Math.abs(dy) * 0.2;
  const cp2x = start.x + dx * 0.75 + (Math.random() - 0.5) * Math.abs(dx) * 0.2;
  const cp2y = start.y + dy * 0.75 + (Math.random() - 0.5) * Math.abs(dy) * 0.2;
  
  // Generate path using cubic Bezier formula
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const t1 = 1 - t;
    
    // Cubic Bezier: B(t) = (1-t)³P₀ + 3(1-t)²tP₁ + 3(1-t)t²P₂ + t³P₃
    const x = 
      t1 * t1 * t1 * start.x +
      3 * t1 * t1 * t * cp1x +
      3 * t1 * t * t * cp2x +
      t * t * t * end.x;
    
    const y = 
      t1 * t1 * t1 * start.y +
      3 * t1 * t1 * t * cp1y +
      3 * t1 * t * t * cp2y +
      t * t * t * end.y;
    
    path.push({ x: Math.round(x), y: Math.round(y) });
  }
  
  return path;
}

/**
 * Check if a typo should occur (1% chance)
 * 
 * @returns {boolean} True if typo should occur
 */
function shouldMakeTypo() {
  return Math.random() < 0.01; // 1% typo rate
}

/**
 * Get a realistic typo for a character
 * Based on keyboard proximity (QWERTY layout)
 * 
 * @param {string} char - Intended character
 * @returns {string} Typo character (adjacent key)
 */
function getTypo(char) {
  // QWERTY keyboard adjacency map
  const adjacency = {
    'q': ['w', 'a', 's'],
    'w': ['q', 'e', 's', 'd'],
    'e': ['w', 'r', 'd', 'f'],
    'r': ['e', 't', 'f', 'g'],
    't': ['r', 'y', 'g', 'h'],
    'y': ['t', 'u', 'h', 'j'],
    'u': ['y', 'i', 'j', 'k'],
    'i': ['u', 'o', 'k', 'l'],
    'o': ['i', 'p', 'l'],
    'p': ['o', 'l'],
    'a': ['q', 's', 'z'],
    's': ['w', 'a', 'd', 'z', 'x'],
    'd': ['e', 's', 'f', 'x', 'c'],
    'f': ['r', 'd', 'g', 'c', 'v'],
    'g': ['t', 'f', 'h', 'v', 'b'],
    'h': ['y', 'g', 'j', 'b', 'n'],
    'j': ['u', 'h', 'k', 'n', 'm'],
    'k': ['i', 'j', 'l', 'm'],
    'l': ['o', 'k', 'p'],
    'z': ['a', 's', 'x'],
    'x': ['z', 's', 'd', 'c'],
    'c': ['x', 'd', 'f', 'v'],
    'v': ['c', 'f', 'g', 'b'],
    'b': ['v', 'g', 'h', 'n'],
    'n': ['b', 'h', 'j', 'm'],
    'm': ['n', 'j', 'k']
  };
  
  const lower = char.toLowerCase();
  const adjacent = adjacency[lower];
  
  if (adjacent && adjacent.length > 0) {
    const typo = adjacent[Math.floor(Math.random() * adjacent.length)];
    // Preserve case
    return char === char.toUpperCase() ? typo.toUpperCase() : typo;
  }
  
  return char; // No typo if not in map
}

/**
 * Simulate realistic typing with:
 * - Gamma-distributed keystroke timing
 * - 1% typo rate with backspace correction
 * - Digraph effects (character pair timing)
 * 
 * @param {Object} page - Playwright page object
 * @param {string} text - Text to type
 * @returns {Promise<void>}
 */
async function typeRealistic(page, text) {
  let prevChar = '';
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    
    // Simulate typo with 1% probability
    if (shouldMakeTypo() && /[a-zA-Z]/.test(char)) {
      const typo = getTypo(char);
      
      if (typo !== char) {
        logger.log(`[TYPO] Typing '${typo}' instead of '${char}', will correct`);
        
        // Type the typo
        await page.keyboard.type(typo);
        await page.waitForTimeout(getKeystrokeDelay(typo, prevChar));
        
        // Pause (realize mistake)
        await page.waitForTimeout(150 + Math.random() * 200);
        
        // Backspace
        await page.keyboard.press('Backspace');
        await page.waitForTimeout(80 + Math.random() * 100);
        
        // Type correct character
        await page.keyboard.type(char);
        await page.waitForTimeout(getKeystrokeDelay(char, prevChar));
      }
    } else {
      // Type normally
      await page.keyboard.type(char);
      await page.waitForTimeout(getKeystrokeDelay(char, prevChar));
    }
    
    prevChar = char;
  }
}

/**
 * Simulate realistic mouse movement using Bezier curves
 * 
 * @param {Object} page - Playwright page object
 * @param {Object} target - Target position {x, y}
 * @returns {Promise<void>}
 */
async function moveMouseRealistic(page, target) {
  // Get current mouse position (approximate - start from viewport center if unknown)
  const viewport = page.viewportSize();
  const start = {
    x: viewport.width / 2,
    y: viewport.height / 2
  };
  
  // Calculate distance for Fitts's Law
  const distance = Math.sqrt(
    Math.pow(target.x - start.x, 2) + 
    Math.pow(target.y - start.y, 2)
  );
  
  // Assume reasonable target width (buttons ~100px, links ~50px)
  const targetWidth = 75;
  
  // Get movement time based on Fitts's Law
  const totalTime = getFittsLawDelay(distance, targetWidth);
  
  // Generate Bezier curve path
  const steps = Math.max(10, Math.floor(distance / 50)); // More steps for longer distances
  const path = generateBezierPath(start, target, steps);
  
  // Move mouse along path
  const timePerStep = totalTime / path.length;
  
  for (const point of path) {
    await page.mouse.move(point.x, point.y);
    await page.waitForTimeout(timePerStep + (Math.random() - 0.5) * timePerStep * 0.3);
  }
}

module.exports = {
  gammaRandom,
  randomNormal,
  getKeystrokeDelay,
  getFittsLawDelay,
  generateBezierPath,
  shouldMakeTypo,
  getTypo,
  typeRealistic,
  moveMouseRealistic
};
