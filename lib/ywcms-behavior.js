
/**
 * YWCMS Human Behavior Simulator
 * 
 * Simulates realistic human interactions:
 * - Natural mouse movements using bezier curves
 * - Realistic typing patterns with variance
 * - Random micro-actions (scrolls, pauses, highlights)
 * - Reading time simulation based on content length
 * 
 * Part of: You Won't Catch Me Slippin' (YWCMS) Security Suite
 * Created: 2026-02-24
 */

const { Logger } = require('./logger');
const logger = new Logger('ywcms-behavior.js');

class YWCMSBehavior {
    constructor(page, options = {}) {
        this.page = page;
        this.options = {
            // Typing speed variance (ms per character)
            typingSpeedMin: 50,
            typingSpeedMax: 200,
            typoChance: 0.02, // 2% chance of typo
            
            // Mouse movement
            mouseCurvePoints: 10,
            mouseStepDelay: 10,
            
            // Reading simulation
            wordsPerMinute: 250,
            pauseAtPunctuation: true,
            
            // Micro-actions
            scrollProbability: 0.3,
            highlightProbability: 0.15,
            randomPauseProbability: 0.2,
            
            ...options
        };
        
        this.lastActionTime = Date.now();
    }

    // ========================================
    // NATURAL MOUSE MOVEMENT (BEZIER CURVES)
    // ========================================

    /**
     * Generate bezier curve points between two coordinates
     */
    generateBezierCurve(start, end, controlPoints = 2) {
        const points = [];
        const steps = this.options.mouseCurvePoints;
        
        // Generate random control points for natural curve
        const controls = [];
        for (let i = 0; i < controlPoints; i++) {
            controls.push({
                x: start.x + (end.x - start.x) * Math.random(),
                y: start.y + (end.y - start.y) * Math.random()
            });
        }
        
        // Calculate bezier curve points
        for (let t = 0; t <= 1; t += 1 / steps) {
            const point = this.bezierPoint(t, start, controls, end);
            points.push(point);
        }
        
        return points;
    }

    /**
     * Calculate point on bezier curve
     */
    bezierPoint(t, start, controls, end) {
        const allPoints = [start, ...controls, end];
        let points = [...allPoints];
        
        while (points.length > 1) {
            const newPoints = [];
            for (let i = 0; i < points.length - 1; i++) {
                newPoints.push({
                    x: points[i].x + (points[i + 1].x - points[i].x) * t,
                    y: points[i].y + (points[i + 1].y - points[i].y) * t
                });
            }
            points = newPoints;
        }
        
        return points[0];
    }

    /**
     * Move mouse naturally to element
     */
    async moveMouseNaturally(selector) {
        try {
            const element = await this.page.$(selector);
            if (!element) {
                throw new Error(`Element not found: ${selector}`);
            }
            
            const box = await element.boundingBox();
            if (!box) {
                throw new Error(`Element has no bounding box: ${selector}`);
            }
            
            // Current mouse position (approximate)
            const currentPos = { x: 100, y: 100 }; // Default starting position
            
            // Target position (random point within element)
            const targetPos = {
                x: box.x + box.width * (0.3 + Math.random() * 0.4),
                y: box.y + box.height * (0.3 + Math.random() * 0.4)
            };
            
            // Generate smooth curve
            const curve = this.generateBezierCurve(currentPos, targetPos, 2);
            
            // Move along curve
            for (const point of curve) {
                await this.page.mouse.move(point.x, point.y);
                await this.randomDelay(this.options.mouseStepDelay, this.options.mouseStepDelay + 5);
            }
            
            // Small random wiggle at end (human imperfection)
            const wiggle = { x: targetPos.x + (Math.random() - 0.5) * 3, y: targetPos.y + (Math.random() - 0.5) * 3 };
            await this.page.mouse.move(wiggle.x, wiggle.y);
            
        } catch (error) {
            logger.log(`[YWCMS Behavior] Mouse movement failed: ${error.message}`);
        }
    }

    // ========================================
    // REALISTIC TYPING WITH VARIANCE
    // ========================================

    /**
     * Type text with human-like patterns
     */
    async humanType(selector, text) {
        logger.log(`[YWCMS Behavior] Human typing: ${text.substring(0, 30)}...`);
        
        // Click into field naturally
        await this.moveMouseNaturally(selector);
        await this.randomDelay(100, 300);
        await this.page.click(selector);
        await this.randomDelay(200, 500);
        
        // Type each character with variance
        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            
            // Random typo?
            if (Math.random() < this.options.typoChance) {
                await this.typeTypo(char);
            } else {
                await this.page.keyboard.type(char);
            }
            
            // Variable delay based on character type
            const delay = this.getTypingDelay(char, text[i + 1]);
            await this.randomDelay(delay.min, delay.max);
            
            // Random pause mid-typing (thinking)
            if (Math.random() < 0.05 && i > text.length * 0.3) {
                await this.randomDelay(500, 1500);
            }
        }
        
        this.lastActionTime = Date.now();
    }

    /**
     * Simulate a typo and correction
     */
    async typeTypo(correctChar) {
        // Type wrong character
        const wrongChar = this.getRandomNearbyKey(correctChar);
        await this.page.keyboard.type(wrongChar);
        await this.randomDelay(100, 300);
        
        // Realize mistake (pause)
        await this.randomDelay(200, 500);
        
        // Backspace
        await this.page.keyboard.press('Backspace');
        await this.randomDelay(100, 200);
        
        // Type correct character
        await this.page.keyboard.type(correctChar);
    }

    /**
     * Get random nearby key (for typos)
     */
    getRandomNearbyKey(char) {
        const keyboard = {
            'a': ['s', 'q', 'w', 'z'],
            'e': ['w', 'r', 'd', 's'],
            'i': ['u', 'o', 'k', 'j'],
            'o': ['i', 'p', 'l', 'k'],
            's': ['a', 'd', 'w', 'x'],
            't': ['r', 'y', 'g', 'f'],
            'n': ['b', 'm', 'h', 'j']
        };
        
        const nearby = keyboard[char.toLowerCase()];
        if (nearby) {
            return nearby[Math.floor(Math.random() * nearby.length)];
        }
        return char;
    }

    /**
     * Get typing delay based on character type
     */
    getTypingDelay(char, nextChar) {
        const { typingSpeedMin, typingSpeedMax } = this.options;
        
        // Longer delay after spaces and punctuation
        if (char === ' ') {
            return { min: typingSpeedMax, max: typingSpeedMax + 100 };
        }
        if (['.', ',', '!', '?'].includes(char)) {
            return { min: typingSpeedMax + 50, max: typingSpeedMax + 200 };
        }
        
        // Shorter delay for consecutive same characters
        if (char === nextChar) {
            return { min: typingSpeedMin - 20, max: typingSpeedMin + 20 };
        }
        
        // Normal variance
        return { min: typingSpeedMin, max: typingSpeedMax };
    }

    // ========================================
    // RANDOM MICRO-ACTIONS
    // ========================================

    /**
     * Perform random human-like micro-actions
     */
    async performMicroActions() {
        const actions = [];
        
        if (Math.random() < this.options.scrollProbability) {
            actions.push('scroll');
        }
        if (Math.random() < this.options.highlightProbability) {
            actions.push('highlight');
        }
        if (Math.random() < this.options.randomPauseProbability) {
            actions.push('pause');
        }
        
        for (const action of actions) {
            await this[`microAction_${action}`]();
        }
    }

    /**
     * Random scroll action
     */
    async microAction_scroll() {
        const scrollAmount = Math.floor(Math.random() * 300) + 100;
        const direction = Math.random() > 0.5 ? 1 : -1;
        
        await this.page.evaluate((amount, dir) => {
            window.scrollBy({
                top: amount * dir,
                behavior: 'smooth'
            });
        }, scrollAmount, direction);
        
        await this.randomDelay(500, 1500);
        logger.log(`[YWCMS Behavior] Micro-action: Scrolled ${scrollAmount * direction}px`);
    }

    /**
     * Random text highlight
     */
    async microAction_highlight() {
        try {
            // Find random text node and highlight some text
            await this.page.evaluate(() => {
                const walker = document.createTreeWalker(
                    document.body,
                    NodeFilter.SHOW_TEXT
                );
                
                const textNodes = [];
                let node;
                while (node = walker.nextNode()) {
                    if (node.textContent.trim().length > 20) {
                        textNodes.push(node);
                    }
                }
                
                if (textNodes.length > 0) {
                    const randomNode = textNodes[Math.floor(Math.random() * textNodes.length)];
                    const range = document.createRange();
                    const start = Math.floor(Math.random() * (randomNode.length - 10));
                    range.setStart(randomNode, start);
                    range.setEnd(randomNode, start + 5 + Math.floor(Math.random() * 10));
                    
                    const selection = window.getSelection();
                    selection.removeAllRanges();
                    selection.addRange(range);
                }
            });
            
            await this.randomDelay(1000, 2000);
            
            // Clear selection
            await this.page.evaluate(() => {
                window.getSelection().removeAllRanges();
            });
            
            logger.log('[YWCMS Behavior] Micro-action: Highlighted text');
        } catch (error) {
            // Silently fail - not critical
        }
    }

    /**
     * Random pause (thinking/reading)
     */
    async microAction_pause() {
        const pauseDuration = Math.floor(Math.random() * 2000) + 1000;
        await this.randomDelay(pauseDuration, pauseDuration + 500);
        logger.log(`[YWCMS Behavior] Micro-action: Paused for ${pauseDuration}ms`);
    }

    // ========================================
    // READING TIME SIMULATION
    // ========================================

    /**
     * Simulate reading time based on page content
     */
    async simulateReading(selector = 'body') {
        try {
            const wordCount = await this.page.evaluate((sel) => {
                const element = document.querySelector(sel);
                if (!element) return 0;
                
                const text = element.innerText || element.textContent;
                return text.split(/\s+/).filter(word => word.length > 0).length;
            }, selector);
            
            if (wordCount === 0) {
                logger.log('[YWCMS Behavior] No content to read');
                return;
            }
            
            // Calculate reading time
            const readingTimeMs = (wordCount / this.options.wordsPerMinute) * 60 * 1000;
            const randomizedTime = readingTimeMs * (0.7 + Math.random() * 0.6); // ±30% variance
            
            logger.log(`[YWCMS Behavior] Simulating reading: ${wordCount} words (~${Math.round(randomizedTime / 1000)}s)`);
            
            // Break reading into chunks with micro-actions
            const chunks = Math.ceil(randomizedTime / 5000);
            for (let i = 0; i < chunks; i++) {
                await this.randomDelay(4000, 6000);
                
                // Random micro-action while reading
                if (Math.random() < 0.4) {
                    await this.performMicroActions();
                }
            }
            
            this.lastActionTime = Date.now();
            
        } catch (error) {
            logger.log(`[YWCMS Behavior] Reading simulation failed: ${error.message}`);
        }
    }

    // ========================================
    // UTILITIES
    // ========================================

    /**
     * Random delay with natural variance
     */
    async randomDelay(min, max) {
        const delay = Math.floor(Math.random() * (max - min + 1)) + min;
        await this.page.waitForTimeout(delay);
    }

    /**
     * Get time since last action (useful for session tracking)
     */
    getTimeSinceLastAction() {
        return Date.now() - this.lastActionTime;
    }
}

module.exports = { YWCMSBehavior };
