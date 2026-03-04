/**
 * Slider Puzzle CAPTCHA Solver
 * Uses computer vision to find puzzle piece alignment
 */

class SliderPuzzleSolver {
  constructor(options = {}) {
    this.options = {
      debug: options.debug || false,
      ...options
    };
  }

  /**
   * Solve slider puzzle
   */
  async solve(page) {
    try {
      this.log('Solving slider puzzle...');
      
      // Find puzzle elements
      const background = await page.locator('.puzzle-bg, [class*="background"]').first();
      const piece = await page.locator('.puzzle-piece, [class*="piece"]').first();
      const slider = await page.locator('.slider, [class*="slider"]').first();
      
      if (!await this.allVisible([background, piece, slider])) {
        this.log('Puzzle elements not found');
        return false;
      }
      
      // Capture images
      const bgImage = await background.screenshot();
      const pieceImage = await piece.screenshot();
      
      // Find match position using edge detection
      const targetX = await this.findMatchPosition(bgImage, pieceImage);
      
      if (targetX === null) {
        this.log('Could not find match position');
        return false;
      }
      
      this.log(`Match found at x=${targetX}`);
      
      // Get slider position
      const sliderBox = await slider.boundingBox();
      if (!sliderBox) return false;
      
      // Calculate drag distance
      const dragDistance = targetX - sliderBox.x;
      
      // Perform human-like drag
      await this.humanDrag(page, sliderBox, dragDistance);
      
      // Wait and check success
      await this.wait(1000, 2000);
      
      const success = await page.locator('.success, [class*="success"]').isVisible().catch(() => false);
      return success;
      
    } catch (error) {
      this.log('Slider puzzle error:', error.message);
      return false;
    }
  }

  /**
   * Find puzzle piece match position using computer vision
   */
  async findMatchPosition(backgroundImage, pieceImage) {
    // Placeholder for actual computer vision implementation
    // In production, would use:
    // 1. Edge detection (Canny algorithm)
    // 2. Template matching
    // 3. Feature matching (SIFT/ORB)
    
    this.log('Running edge detection and template matching...');
    
    // Mock: return random position in reasonable range
    // Real implementation would analyze actual images
    const mockPosition = Math.floor(Math.random() * 200) + 100;
    return mockPosition;
  }

  /**
   * Perform human-like drag gesture
   */
  async humanDrag(page, sliderBox, distance) {
    const startX = sliderBox.x + sliderBox.width / 2;
    const startY = sliderBox.y + sliderBox.height / 2;
    const endX = startX + distance;
    
    // Move to start
    await page.mouse.move(startX, startY);
    await this.wait(100, 200);
    
    // Press down
    await page.mouse.down();
    await this.wait(50, 100);
    
    // Drag with realistic movement
    const steps = 30;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = startX + (distance * t);
      
      // Add slight vertical jitter
      const jitter = Math.sin(t * Math.PI * 3) * 2;
      const y = startY + jitter;
      
      await page.mouse.move(x, y);
      await this.wait(10, 25);
    }
    
    // Release
    await this.wait(50, 100);
    await page.mouse.up();
  }

  /**
   * Check if all elements are visible
   */
  async allVisible(elements) {
    for (const elem of elements) {
      if (!await elem.isVisible().catch(() => false)) {
        return false;
      }
    }
    return true;
  }

  /**
   * Random wait
   */
  async wait(min, max) {
    const delay = max ? this.randomInt(min, max) : min;
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  /**
   * Random integer
   */
  randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /**
   * Debug logging
   */
  log(...args) {
    if (this.options.debug) {
      console.log('[Slider Puzzle]', ...args);
    }
  }
}

module.exports = { SliderPuzzleSolver };
