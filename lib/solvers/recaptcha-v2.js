/**
 * reCAPTCHA v2 Solver
 * Handles checkbox and image challenge variants
 */

const { BehaviorEngine } = require('./behavior-engine');

class RecaptchaV2Solver {
  constructor(options = {}) {
    this.options = {
      useVision: options.useVision !== false,
      behaviorFirst: options.behaviorFirst !== false,
      maxImageAttempts: options.maxImageAttempts || 3,
      debug: options.debug || false,
      ...options
    };
    
    this.behavior = new BehaviorEngine({ debug: this.options.debug });
    this.stats = { attempts: 0, successes: 0, imageChallengeSolved: 0 };
  }

  /**
   * Main solve method
   */
  async solve(page) {
    try {
      this.stats.attempts++;
      this.log('Starting reCAPTCHA v2 solve...');
      
      // Wait for reCAPTCHA to load
      await this.waitForLoad(page);
      
      // Try behavioral bypass first
      if (this.options.behaviorFirst) {
        const bypassed = await this.behavioralBypass(page);
        if (bypassed) {
          this.stats.successes++;
          return true;
        }
      }
      
      // Click checkbox naturally
      const clicked = await this.clickCheckbox(page);
      if (!clicked) return false;
      
      // Check if image challenge appeared
      const hasChallenge = await this.waitForChallenge(page);
      
      if (hasChallenge) {
        // Solve image challenge
        const solved = await this.solveImageChallenge(page);
        if (solved) {
          this.stats.successes++;
          this.stats.imageChallengeSolved++;
        }
        return solved;
      } else {
        // Checkbox passed without challenge
        const checked = await this.isCheckboxChecked(page);
        if (checked) {
          this.stats.successes++;
        }
        return checked;
      }
      
    } catch (error) {
      this.log('Solve error:', error.message);
      return false;
    }
  }

  /**
   * Wait for reCAPTCHA to load
   */
  async waitForLoad(page, timeout = 15000) {
    try {
      // Wait for any recaptcha iframe
      await page.waitForSelector('iframe[src*="recaptcha"], iframe[title*="reCAPTCHA"], iframe[title*="recaptcha"]', { timeout });
      this.log('✓ reCAPTCHA iframe detected');
      
      // Give extra time for full initialization
      await this.wait(2000, 3000);
      return true;
    } catch (error) {
      this.log('Load timeout - no reCAPTCHA found');
      return false;
    }
  }

  /**
   * Behavioral bypass attempt
   */
  async behavioralBypass(page) {
    try {
      this.log('Attempting behavioral bypass...');
      
      // Pre-interaction warming
      await this.warmupSession(page);
      
      // Try multiple selector strategies for the anchor iframe
      const anchorSelectors = [
        'iframe[src*="recaptcha/api2/anchor"]',
        'iframe[src*="recaptcha/enterprise/anchor"]',
        'iframe[title*="reCAPTCHA"]'
      ];
      
      let frame = null;
      for (const selector of anchorSelectors) {
        try {
          const count = await page.locator(selector).count();
          if (count > 0) {
            this.log(`✓ Found anchor iframe with: ${selector}`);
            frame = page.frameLocator(selector).first();
            break;
          }
        } catch {}
      }
      
      if (!frame) {
        this.log('No anchor iframe found');
        return false;
      }
      
      // Try multiple checkbox selectors
      const checkboxSelectors = [
        '#recaptcha-anchor',
        '.recaptcha-checkbox-border',
        '[role="checkbox"]'
      ];
      
      let checkbox = null;
      for (const selector of checkboxSelectors) {
        try {
          const loc = frame.locator(selector);
          if (await loc.isVisible({ timeout: 2000 }).catch(() => false)) {
            this.log(`✓ Found checkbox with: ${selector}`);
            checkbox = loc;
            break;
          }
        } catch {}
      }
      
      if (!checkbox) {
        this.log('Checkbox not visible');
        return false;
      }
      
      // Try to get bounding box with timeout handling
      let box = null;
      try {
        box = await checkbox.boundingBox({ timeout: 5000 });
      } catch (error) {
        this.log('BoundingBox timeout, trying direct click...');
        // Fallback: just click without mouse path
        await checkbox.click({ delay: this.behavior.getClickDuration() });
        await this.wait(1500, 2500);
        return await this.isCheckboxChecked(page);
      }
      
      if (!box) {
        this.log('No bounding box, direct click...');
        await checkbox.click({ delay: this.behavior.getClickDuration() });
        await this.wait(1500, 2500);
        return await this.isCheckboxChecked(page);
      }
      
      // Generate human-like path
      const path = this.behavior.generateMousePath(
        50, 50,  // Start from random position
        box.x + box.width / 2,
        box.y + box.height / 2,
        25  // Smooth approach
      );
      
      // Execute path
      for (const point of path) {
        await page.mouse.move(point.x, point.y);
        await this.wait(10, 30);
      }
      
      // Hesitate if natural
      if (this.behavior.shouldHesitate()) {
        const hesitation = this.behavior.generateHesitation();
        await this.wait(hesitation.duration);
      }
      
      // Click with natural duration
      const clickDuration = this.behavior.getClickDuration();
      await checkbox.click({ delay: clickDuration });
      
      // Natural post-click pause
      await this.wait(1500, 2500);
      
      // Check if passed
      return await this.isCheckboxChecked(page);
      
    } catch (error) {
      this.log('Behavioral bypass error:', error.message);
      return false;
    }
  }

  /**
   * Click checkbox naturally
   */
  async clickCheckbox(page) {
    try {
      // Try multiple selector strategies
      const anchorSelectors = [
        'iframe[src*="recaptcha/api2/anchor"]',
        'iframe[src*="recaptcha/enterprise/anchor"]',
        'iframe[title*="reCAPTCHA"]'
      ];
      
      let frame = null;
      for (const selector of anchorSelectors) {
        try {
          const count = await page.locator(selector).count();
          if (count > 0) {
            frame = page.frameLocator(selector).first();
            break;
          }
        } catch {}
      }
      
      if (!frame) {
        this.log('No anchor iframe found');
        return false;
      }
      
      // Try multiple checkbox selectors
      const checkboxSelectors = [
        '#recaptcha-anchor',
        '.recaptcha-checkbox-border',
        '[role="checkbox"]'
      ];
      
      let checkbox = null;
      for (const selector of checkboxSelectors) {
        try {
          const loc = frame.locator(selector);
          if (await loc.isVisible({ timeout: 2000 }).catch(() => false)) {
            checkbox = loc;
            break;
          }
        } catch {}
      }
      
      if (!checkbox) {
        this.log('Checkbox not visible');
        return false;
      }
      
      await checkbox.click({ delay: this.randomInt(50, 120) });
      await this.wait(2000, 3000);
      
      return true;
      
    } catch (error) {
      this.log('Checkbox click error:', error.message);
      return false;
    }
  }

  /**
   * Wait for image challenge to appear (or not)
   */
  async waitForChallenge(page, timeout = 5000) {
    try {
      // Try multiple selector strategies for bframe
      const bframeSelectors = [
        'iframe[src*="recaptcha/api2/bframe"]',
        'iframe[src*="recaptcha/enterprise/bframe"]',
        'iframe[title*="recaptcha challenge"]'
      ];
      
      for (const selector of bframeSelectors) {
        try {
          const count = await page.locator(selector).count();
          if (count > 0) {
            const frame = page.frameLocator(selector).first();
            await frame.locator('.rc-imageselect').waitFor({ timeout });
            this.log('✓ Image challenge appeared');
            return true;
          }
        } catch {}
      }
      
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Check if checkbox is checked
   */
  async isCheckboxChecked(page) {
    try {
      // Try multiple selector strategies
      const anchorSelectors = [
        'iframe[src*="recaptcha/api2/anchor"]',
        'iframe[src*="recaptcha/enterprise/anchor"]',
        'iframe[title*="reCAPTCHA"]'
      ];
      
      for (const selector of anchorSelectors) {
        try {
          const count = await page.locator(selector).count();
          if (count > 0) {
            const frame = page.frameLocator(selector).first();
            const isChecked = await frame.locator('.recaptcha-checkbox-checked').isVisible().catch(() => false);
            if (isChecked) {
              this.log('✓ Checkbox is checked!');
              return true;
            }
          }
        } catch {}
      }
      
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Solve image challenge
   */
  async solveImageChallenge(page) {
    this.log('Solving image challenge...');
    
    if (!this.options.useVision) {
      this.log('Vision solving disabled');
      return false;
    }
    
    try {
      // Try multiple selector strategies for bframe
      const bframeSelectors = [
        'iframe[src*="recaptcha/api2/bframe"]',
        'iframe[src*="recaptcha/enterprise/bframe"]',
        'iframe[title*="recaptcha challenge"]'
      ];
      
      let frame = null;
      for (const selector of bframeSelectors) {
        try {
          const count = await page.locator(selector).count();
          if (count > 0) {
            frame = page.frameLocator(selector).first();
            break;
          }
        } catch {}
      }
      
      if (!frame) {
        this.log('No bframe found');
        return false;
      }
      
      // Get instruction
      const instruction = await frame.locator(
        '.rc-imageselect-desc-no-canonical, .rc-imageselect-instructions'
      ).textContent().catch(() => null);
      
      if (!instruction) {
        this.log('No instruction found');
        return false;
      }
      
      this.log('Challenge:', instruction);
      
      let attempts = 0;
      while (attempts < this.options.maxImageAttempts) {
        attempts++;
        this.log(`Image challenge attempt ${attempts}/${this.options.maxImageAttempts}`);
        
        // Analyze grid with vision
        const positions = await this.analyzeGrid(frame, instruction);
        
        if (positions.length === 0) {
          this.log('No matching tiles found');
          break;
        }
        
        // Click tiles
        for (const pos of positions) {
          const tile = frame.locator('.rc-imageselect-tile').nth(pos - 1);
          await tile.click({ delay: this.randomInt(50, 120) });
          await this.wait(300, 700);
        }
        
        // Click verify
        await this.wait(500, 1000);
        const verifyBtn = frame.locator('#recaptcha-verify-button');
        await verifyBtn.click();
        
        // Wait for result
        await this.wait(2000, 3000);
        
        // Check if solved
        const stillVisible = await frame.locator('.rc-imageselect').isVisible().catch(() => false);
        if (!stillVisible) {
          this.log('✓ Image challenge solved!');
          return true;
        }
      }
      
      return false;
      
    } catch (error) {
      this.log('Image challenge error:', error.message);
      return false;
    }
  }

  /**
   * Analyze grid with vision (placeholder for integration)
   */
  async analyzeGrid(frame, instruction) {
    // This would integrate with vision-solver.js
    // For now, return empty array
    this.log('Vision analysis needed for:', instruction);
    return [];
  }

  /**
   * Warmup session before interaction
   */
  async warmupSession(page) {
    const duration = this.randomInt(3000, 5000);
    const actions = this.behavior.generateViewportExploration(1920, 1080, duration);
    
    for (const action of actions) {
      try {
        switch (action.type) {
          case 'scroll':
            await page.evaluate((dist) => {
              window.scrollBy({ top: dist, behavior: 'smooth' });
            }, action.distance);
            break;
            
          case 'hover':
            await page.mouse.move(action.x, action.y);
            break;
            
          case 'pause':
            await this.wait(action.duration);
            break;
            
          case 'micro-move':
            const current = await page.evaluate(() => ({ x: window.lastMouseX || 100, y: window.lastMouseY || 100 }));
            await page.mouse.move(
              current.x + action.distance,
              current.y + action.distance
            );
            break;
        }
      } catch {}
    }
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
   * Get statistics
   */
  getStats() {
    return {
      ...this.stats,
      successRate: this.stats.attempts > 0 
        ? `${(this.stats.successes / this.stats.attempts * 100).toFixed(1)}%`
        : '0%'
    };
  }

  /**
   * Debug logging
   */
  log(...args) {
    if (this.options.debug) {
      console.log('[reCAPTCHA v2]', ...args);
    }
  }
}

module.exports = { RecaptchaV2Solver };
