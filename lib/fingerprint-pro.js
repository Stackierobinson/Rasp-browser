/**
 * RASP Browser - Advanced Fingerprint Randomization
 * Professional-grade anti-fingerprinting defenses
 * Created: 2026-02-21 by Echo Stardust
 */

const { Logger } = require('./logger');
const logger = new Logger('fingerprint-pro');

class FingerprintPro {
  constructor(seed = null) {
    // Use seed for reproducible randomization (useful for same-session consistency)
    this.seed = seed || Math.random();
    this.rng = this._createSeededRNG(this.seed);
  }

  /**
   * Seeded random number generator for consistent fingerprinting within a session
   */
  _createSeededRNG(seed) {
    return () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
  }

  /**
   * Generate random hardware specs
   */
  generateHardwareProfile() {
    const cpuCores = [2, 4, 6, 8, 12, 16][Math.floor(this.rng() * 6)];
    const memory = [2, 4, 8, 16, 32][Math.floor(this.rng() * 5)];
    const screenResolutions = [
      { width: 1920, height: 1080 },
      { width: 2560, height: 1440 },
      { width: 1366, height: 768 },
      { width: 1440, height: 900 },
      { width: 3840, height: 2160 }
    ];
    const screen = screenResolutions[Math.floor(this.rng() * screenResolutions.length)];

    return { cpuCores, memory, screen };
  }

  /**
   * Generate random WebGL vendor/renderer
   */
  generateWebGLProfile() {
    const vendors = [
      'Google Inc. (NVIDIA)',
      'Google Inc. (Intel)',
      'Google Inc. (AMD)',
      'Google Inc. (Apple)',
      'Intel Inc.'
    ];
    
    const renderers = [
      'ANGLE (NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0)',
      'ANGLE (Intel(R) UHD Graphics 630 Direct3D11 vs_5_0 ps_5_0)',
      'ANGLE (AMD Radeon RX 6700 XT Direct3D11 vs_5_0 ps_5_0)',
      'ANGLE (NVIDIA GeForce GTX 1660 Ti Direct3D11 vs_5_0 ps_5_0)',
      'Mesa DRI Intel(R) UHD Graphics 620 (KBL GT2)',
      'Apple M1'
    ];

    const vendor = vendors[Math.floor(this.rng() * vendors.length)];
    const renderer = renderers[Math.floor(this.rng() * renderers.length)];

    return { vendor, renderer };
  }

  /**
   * Get complete anti-fingerprinting script
   */
  getAntiDetectionScript() {
    const hardware = this.generateHardwareProfile();
    const webgl = this.generateWebGLProfile();
    const canvasNoise = this.rng();
    const audioNoise = this.rng();

    logger.log('[FINGERPRINT] Generating profile:', {
      cpuCores: hardware.cpuCores,
      memory: hardware.memory,
      screen: hardware.screen,
      webglVendor: webgl.vendor,
      canvasNoise: canvasNoise.toFixed(6)
    });

    return `
      (function() {
        'use strict';
        
        // ============================================
        // CANVAS FINGERPRINTING DEFENSE
        // ============================================
        const canvasNoise = ${canvasNoise};
        const originalGetImageData = CanvasRenderingContext2D.prototype.getImageData;
        
        CanvasRenderingContext2D.prototype.getImageData = function(...args) {
          const imageData = originalGetImageData.apply(this, args);
          
          // Add subtle noise to prevent fingerprinting
          for (let i = 0; i < imageData.data.length; i += 4) {
            const noise = Math.floor((Math.random() - 0.5) * canvasNoise * 2);
            imageData.data[i] = Math.max(0, Math.min(255, imageData.data[i] + noise));
            imageData.data[i + 1] = Math.max(0, Math.min(255, imageData.data[i + 1] + noise));
            imageData.data[i + 2] = Math.max(0, Math.min(255, imageData.data[i + 2] + noise));
          }
          
          return imageData;
        };

        const originalToDataURL = HTMLCanvasElement.prototype.toDataURL;
        HTMLCanvasElement.prototype.toDataURL = function(...args) {
          const ctx = this.getContext('2d');
          if (ctx) {
            const imageData = ctx.getImageData(0, 0, this.width, this.height);
            for (let i = 0; i < imageData.data.length; i += 4) {
              const noise = Math.floor((Math.random() - 0.5) * canvasNoise * 2);
              imageData.data[i] = Math.max(0, Math.min(255, imageData.data[i] + noise));
            }
            ctx.putImageData(imageData, 0, 0);
          }
          return originalToDataURL.apply(this, args);
        };

        // ============================================
        // WEBGL FINGERPRINTING DEFENSE
        // ============================================
        const webglVendor = '${webgl.vendor}';
        const webglRenderer = '${webgl.renderer}';
        
        const getParameterProxyHandler = {
          apply: function(target, ctx, args) {
            const param = args[0];
            
            // Spoof UNMASKED_VENDOR_WEBGL
            if (param === 37445) {
              return webglVendor;
            }
            
            // Spoof UNMASKED_RENDERER_WEBGL
            if (param === 37446) {
              return webglRenderer;
            }
            
            return target.apply(ctx, args);
          }
        };

        // Patch WebGLRenderingContext
        if (window.WebGLRenderingContext) {
          const originalGetParameter = WebGLRenderingContext.prototype.getParameter;
          WebGLRenderingContext.prototype.getParameter = new Proxy(
            originalGetParameter,
            getParameterProxyHandler
          );
        }

        // Patch WebGL2RenderingContext
        if (window.WebGL2RenderingContext) {
          const originalGetParameter = WebGL2RenderingContext.prototype.getParameter;
          WebGL2RenderingContext.prototype.getParameter = new Proxy(
            originalGetParameter,
            getParameterProxyHandler
          );
        }

        // ============================================
        // AUDIO CONTEXT FINGERPRINTING DEFENSE
        // ============================================
        const audioNoise = ${audioNoise};
        
        if (window.AudioContext || window.webkitAudioContext) {
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          const originalCreateOscillator = AudioContextClass.prototype.createOscillator;
          
          AudioContextClass.prototype.createOscillator = function() {
            const oscillator = originalCreateOscillator.apply(this, arguments);
            const originalStart = oscillator.start;
            
            oscillator.start = function(...args) {
              // Add slight frequency variation to prevent fingerprinting
              if (this.frequency) {
                const noise = (Math.random() - 0.5) * audioNoise * 10;
                this.frequency.value += noise;
              }
              return originalStart.apply(this, args);
            };
            
            return oscillator;
          };

          // Patch getChannelData to add noise
          if (window.AudioBuffer) {
            const originalGetChannelData = AudioBuffer.prototype.getChannelData;
            AudioBuffer.prototype.getChannelData = function(...args) {
              const channelData = originalGetChannelData.apply(this, args);
              for (let i = 0; i < channelData.length; i++) {
                channelData[i] += (Math.random() - 0.5) * audioNoise * 0.0001;
              }
              return channelData;
            };
          }
        }

        // ============================================
        // HARDWARE RANDOMIZATION
        // ============================================
        Object.defineProperty(navigator, 'hardwareConcurrency', {
          get: () => ${hardware.cpuCores},
          configurable: true
        });

        Object.defineProperty(navigator, 'deviceMemory', {
          get: () => ${hardware.memory},
          configurable: true
        });

        // Screen resolution
        Object.defineProperty(window.screen, 'width', {
          get: () => ${hardware.screen.width},
          configurable: true
        });

        Object.defineProperty(window.screen, 'height', {
          get: () => ${hardware.screen.height},
          configurable: true
        });

        Object.defineProperty(window.screen, 'availWidth', {
          get: () => ${hardware.screen.width},
          configurable: true
        });

        Object.defineProperty(window.screen, 'availHeight', {
          get: () => ${hardware.screen.height - 40},
          configurable: true
        });

        // ============================================
        // FONT DETECTION SPOOFING
        // ============================================
        const commonFonts = [
          'Arial', 'Verdana', 'Helvetica', 'Times New Roman', 'Courier New',
          'Georgia', 'Palatino', 'Garamond', 'Comic Sans MS', 'Trebuchet MS',
          'Arial Black', 'Impact', 'Lucida Sans Unicode', 'Tahoma',
          'Lucida Console', 'Monaco', 'Courier', 'Bradley Hand', 'Brush Script MT'
        ];

        // Intercept canvas-based font detection
        const originalMeasureText = CanvasRenderingContext2D.prototype.measureText;
        CanvasRenderingContext2D.prototype.measureText = function(text) {
          const result = originalMeasureText.apply(this, arguments);
          
          // Add slight random variation to width measurements
          const noise = (Math.random() - 0.5) * 0.1;
          const originalWidth = result.width;
          
          return {
            ...result,
            width: originalWidth + noise,
            actualBoundingBoxLeft: result.actualBoundingBoxLeft,
            actualBoundingBoxRight: result.actualBoundingBoxRight + noise
          };
        };

        // Mock fonts property for APIs that check it
        Object.defineProperty(document, 'fonts', {
          get: () => ({
            check: (font) => {
              // Return true for common fonts, random for others
              const fontFamily = font.split(' ').pop().replace(/["']/g, '');
              return commonFonts.includes(fontFamily) ? true : Math.random() > 0.5;
            },
            ready: Promise.resolve(),
            size: commonFonts.length
          }),
          configurable: true
        });

        // ============================================
        // ADDITIONAL PROTECTIONS
        // ============================================
        
        // Battery API spoofing
        if (navigator.getBattery) {
          navigator.getBattery = async () => ({
            charging: true,
            chargingTime: 0,
            dischargingTime: Infinity,
            level: 1.0,
            addEventListener: () => {},
            removeEventListener: () => {}
          });
        }

        // MediaDevices enumeration spoofing
        if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
          const originalEnumerateDevices = navigator.mediaDevices.enumerateDevices;
          navigator.mediaDevices.enumerateDevices = async function() {
            const devices = await originalEnumerateDevices.apply(this);
            // Return generic device labels
            return devices.map((device, i) => ({
              ...device,
              label: '',
              deviceId: 'default' + i,
              groupId: 'group' + Math.floor(i / 2)
            }));
          };
        }

        // Performance timing spoofing (add random jitter)
        if (window.performance && window.performance.timing) {
          const originalTiming = window.performance.timing;
          const jitter = Math.random() * 10;
          
          Object.keys(originalTiming).forEach(key => {
            if (typeof originalTiming[key] === 'number' && originalTiming[key] > 0) {
              Object.defineProperty(window.performance.timing, key, {
                get: () => originalTiming[key] + jitter,
                configurable: true
              });
            }
          });
        }

        console.log('[RASP] Advanced fingerprint protection active ✓');
      })();
    `;
  }

  /**
   * Apply fingerprint protection to a Playwright context
   */
  async applyToContext(context) {
    const script = this.getAntiDetectionScript();
    await context.addInitScript(script);
    logger.log('[FINGERPRINT] Protection applied to context');
  }
}

module.exports = { FingerprintPro };
