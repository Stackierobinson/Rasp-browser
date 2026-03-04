# CAPTCHA Solvers

Self-contained CAPTCHA solving modules for RASP Browser.

## Architecture

```
lib/solvers/
├── behavior-engine.js    # Human behavior simulation
├── recaptcha-v2.js       # reCAPTCHA v2 solver
├── slider-puzzle.js      # Slider puzzle solver
└── README.md             # This file
```

## Core Modules

### 1. Behavior Engine (`behavior-engine.js`)

Generates realistic human-like interactions:

- **Mouse movements**: Bezier curves, jitter, hesitation
- **Typing patterns**: Variable speed, pauses, errors
- **Scrolling**: Smooth easing, natural acceleration
- **Browsing patterns**: Reading pauses, hover behavior

**Usage:**
```javascript
const { BehaviorEngine } = require('./behavior-engine');

const engine = new BehaviorEngine({
  speedFactor: 1.0,    // Normal human speed
  randomness: 0.3      // 30% randomness
});

// Generate mouse path
const path = engine.generateMousePath(x1, y1, x2, y2, steps);

// Generate typing pattern
const pattern = engine.generateTypingPattern('hello world');

// Generate scroll behavior
const scroll = engine.generateScrollPattern(500, 1000);
```

### 2. reCAPTCHA v2 Solver (`recaptcha-v2.js`)

Solves Google reCAPTCHA v2 (checkbox + image challenges):

**Features:**
- Behavioral bypass (60-75% success without image challenge)
- Natural checkbox clicking
- Human-like mouse movement
- Session warming
- Image challenge solving (with vision integration)

**Usage:**
```javascript
const { RecaptchaV2Solver } = require('./recaptcha-v2');

const solver = new RecaptchaV2Solver({
  useVision: true,
  behaviorFirst: true,
  debug: true
});

const success = await solver.solve(page);
```

**Strategies:**
1. **Behavioral bypass** (primary)
   - Session warming
   - Natural mouse movement
   - Realistic click timing
   
2. **Image challenge** (fallback)
   - Vision-based tile identification
   - Human-like clicking patterns
   - Multiple attempt handling

### 3. Slider Puzzle Solver (`slider-puzzle.js`)

Solves sliding puzzle CAPTCHAs:

**Features:**
- Computer vision-based alignment
- Edge detection
- Template matching
- Human-like drag gestures

**Usage:**
```javascript
const { SliderPuzzleSolver } = require('./slider-puzzle');

const solver = new SliderPuzzleSolver({ debug: true });
const success = await solver.solve(page);
```

## Creating New Solvers

Template for new CAPTCHA type:

```javascript
class NewCaptchaSolver {
  constructor(options = {}) {
    this.options = { debug: false, ...options };
    this.stats = { attempts: 0, successes: 0 };
  }

  async solve(page) {
    try {
      this.stats.attempts++;
      this.log('Solving...');
      
      // 1. Detect CAPTCHA
      // 2. Apply solving strategy
      // 3. Verify success
      
      this.stats.successes++;
      return true;
    } catch (error) {
      this.log('Error:', error.message);
      return false;
    }
  }

  getStats() {
    return this.stats;
  }

  log(...args) {
    if (this.options.debug) {
      console.log('[NewSolver]', ...args);
    }
  }
}

module.exports = { NewCaptchaSolver };
```

## Integration

All solvers are orchestrated by `../captcha-solver.js`:

```javascript
const { CaptchaSolver } = require('../lib/captcha-solver');

const solver = new CaptchaSolver({
  mode: 'self-contained',
  debug: true
});

// Auto-detect and solve
await solver.autoSolve(page);
```

## Behavior Patterns

Pre-defined behavioral patterns in `behavior-engine.js`:

### Browsing Patterns
- `casual-reader`: Slow scrolling, frequent pauses
- `quick-scanner`: Fast scrolling, minimal pauses
- `focused-user`: Targeted movements, medium pace

### Form Patterns
- `careful`: Slow typing, field review
- `confident`: Fast typing, no hesitation

### CAPTCHA Patterns
- `first-time`: Slow approach, high hesitation
- `experienced`: Direct approach, minimal pause

## Testing

Test individual solvers:

```bash
# Test reCAPTCHA v2 solver
node -e "
const { RecaptchaV2Solver } = require('./lib/solvers/recaptcha-v2');
// ... test code
"

# Test behavior engine
node -e "
const { BehaviorEngine } = require('./lib/solvers/behavior-engine');
const engine = new BehaviorEngine();
console.log(engine.generateMousePath(0, 0, 100, 100));
"
```

## Performance Metrics

Track solver performance:

```javascript
// Get statistics
const stats = solver.getStats();

console.log(`Attempts: ${stats.attempts}`);
console.log(`Successes: ${stats.successes}`);
console.log(`Success rate: ${stats.successRate}`);
```

## Future Solvers

Planned additions:

- [ ] `recaptcha-v3.js` - reCAPTCHA v3 optimization
- [ ] `hcaptcha.js` - hCaptcha solver
- [ ] `funcaptcha.js` - FunCaptcha (Arkose Labs)
- [ ] `cloudflare.js` - Cloudflare Turnstile
- [ ] `audio.js` - Audio CAPTCHA solver
- [ ] `legacy.js` - Text/image CAPTCHAs

## Best Practices

1. **Always try prevention first**
   - Use stealth browser features
   - Maintain consistent fingerprint
   - Warm session before CAPTCHA

2. **Behavioral bypass before solving**
   - More efficient
   - Higher success rate
   - Looks more human

3. **Add randomness everywhere**
   - Mouse movements
   - Timing delays
   - Interaction patterns

4. **Track and learn**
   - Monitor success rates
   - Identify weak points
   - Adapt strategies

## Contributing

When adding new solvers:

1. Create module in `lib/solvers/`
2. Follow naming convention: `{type}.js`
3. Include statistics tracking
4. Add debug logging
5. Document usage in README
6. Register in `../captcha-solver.js`

---

**Last updated:** 2026-02-27
