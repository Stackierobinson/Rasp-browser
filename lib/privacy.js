
/**
 * RASP Privacy Module
 * 
 * Essential privacy protections from top secure browsers:
 * - Canvas fingerprinting protection
 * - WebRTC leak protection
 * - Cookie isolation
 * - HTTPS-only mode
 * - Font fingerprinting protection
 * - Audio fingerprinting protection
 * - Timezone/locale spoofing
 * - Hardware spoofing
 * 
 * Based on: Tor Browser, Brave, Mullvad Browser
 */

const { Logger } = require('./logger');
const logger = new Logger('privacy.js');

class RASPPrivacy {
    constructor(options = {}) {
        this.httpsOnly = options.httpsOnly !== false; // Default true
        this.blockWebRTC = options.blockWebRTC !== false; // Default true
        this.isolateCookies = options.isolateCookies !== false; // Default true
        this.blockCanvas = options.blockCanvas !== false; // Default true
        this.blockFonts = options.blockFonts !== false; // Default true
        this.blockAudio = options.blockAudio !== false; // Default true
        this.spoofTimezone = options.spoofTimezone !== false; // Default true
        this.spoofLocale = options.spoofLocale !== false; // Default true
        this.spoofHardware = options.spoofHardware !== false; // Default true
    }

    // ========================================
    // CONTEXT OPTIONS
    // ========================================

    /**
     * Get privacy-hardened context options
     */
    getPrivacyContextOptions() {
        const options = {
            // Locale spoofing
            locale: this.spoofLocale ? 'en-US' : undefined,
            timezoneId: this.spoofTimezone ? 'UTC' : undefined,
            
            // Permissions (deny all)
            permissions: [],
            
            // Geolocation disabled
            geolocation: undefined,
            
            // No persistent storage
            storageState: undefined,
            
            // Color scheme
            colorScheme: 'light',
            
            // Reduced motion (anti-fingerprinting)
            reducedMotion: 'reduce',
            
            // No service workers (tracking vector)
            serviceWorkers: 'block'
        };
        
        return options;
    }

    // ========================================
    // PAGE SCRIPTS (Anti-Fingerprinting)
    // ========================================

    /**
     * Apply all privacy protections to a page
     */
    async applyPrivacyScripts(page) {
        // Apply each protection
        if (this.blockCanvas) await this.protectCanvas(page);
        if (this.blockWebRTC) await this.protectWebRTC(page);
        if (this.blockFonts) await this.protectFonts(page);
        if (this.blockAudio) await this.protectAudio(page);
        if (this.spoofHardware) await this.protectHardware(page);
        
        // Additional protections
        await this.blockTrackingAPIs(page);
        await this.protectWebGL(page);
        await this.protectBattery(page);
    }

    /**
     * Canvas fingerprinting protection
     * 
     * Adds subtle noise to canvas to prevent fingerprinting
     * while keeping canvas functional
     */
    async protectCanvas(page) {
        await page.addInitScript(() => {
            const originalToDataURL = HTMLCanvasElement.prototype.toDataURL;
            const originalToBlob = HTMLCanvasElement.prototype.toBlob;
            const originalGetImageData = CanvasRenderingContext2D.prototype.getImageData;
            
            // Add noise function
            const addNoise = (imageData) => {
                const data = imageData.data;
                for (let i = 0; i < data.length; i += 4) {
                    // Add random noise to RGB (not alpha)
                    data[i] += Math.floor(Math.random() * 10) - 5;
                    data[i + 1] += Math.floor(Math.random() * 10) - 5;
                    data[i + 2] += Math.floor(Math.random() * 10) - 5;
                }
                return imageData;
            };
            
            // Override toDataURL
            HTMLCanvasElement.prototype.toDataURL = function() {
                const ctx = this.getContext('2d');
                if (ctx) {
                    const imageData = ctx.getImageData(0, 0, this.width, this.height);
                    addNoise(imageData);
                    ctx.putImageData(imageData, 0, 0);
                }
                return originalToDataURL.apply(this, arguments);
            };
            
            // Override toBlob
            HTMLCanvasElement.prototype.toBlob = function() {
                const ctx = this.getContext('2d');
                if (ctx) {
                    const imageData = ctx.getImageData(0, 0, this.width, this.height);
                    addNoise(imageData);
                    ctx.putImageData(imageData, 0, 0);
                }
                return originalToBlob.apply(this, arguments);
            };
            
            // Override getImageData
            CanvasRenderingContext2D.prototype.getImageData = function() {
                const imageData = originalGetImageData.apply(this, arguments);
                return addNoise(imageData);
            };
        });
    }

    /**
     * WebRTC leak protection
     * 
     * Prevents IP address leakage through WebRTC
     */
    async protectWebRTC(page) {
        await page.addInitScript(() => {
            // Block WebRTC entirely
            delete window.RTCPeerConnection;
            delete window.RTCDataChannel;
            delete window.RTCSessionDescription;
            delete window.webkitRTCPeerConnection;
            delete window.mozRTCPeerConnection;
            
            // Block getUserMedia (camera/mic access)
            if (navigator.mediaDevices) {
                const originalGetUserMedia = navigator.mediaDevices.getUserMedia;
                navigator.mediaDevices.getUserMedia = function() {
                    return Promise.reject(new DOMException('Permission denied', 'NotAllowedError'));
                };
            }
            
            // Block legacy getUserMedia
            if (navigator.getUserMedia) {
                navigator.getUserMedia = function(constraints, success, error) {
                    error(new DOMException('Permission denied', 'NotAllowedError'));
                };
            }
        });
    }

    /**
     * Font fingerprinting protection
     * 
     * Limits font enumeration to standard fonts only
     */
    async protectFonts(page) {
        await page.addInitScript(() => {
            // Standard safe fonts
            const safeFonts = [
                'Arial', 'Arial Black', 'Comic Sans MS', 'Courier New',
                'Georgia', 'Impact', 'Times New Roman', 'Trebuchet MS',
                'Verdana', 'monospace', 'sans-serif', 'serif'
            ];
            
            // Override font detection
            if (document.fonts) {
                const originalCheck = document.fonts.check;
                document.fonts.check = function(font) {
                    const fontFamily = font.match(/['"]([^'"]+)['"]/)?.[1];
                    if (fontFamily && !safeFonts.includes(fontFamily)) {
                        return false;
                    }
                    return originalCheck.apply(this, arguments);
                };
                
                // Override font loading
                const originalLoad = document.fonts.load;
                document.fonts.load = function(font) {
                    const fontFamily = font.match(/['"]([^'"]+)['"]/)?.[1];
                    if (fontFamily && !safeFonts.includes(fontFamily)) {
                        return Promise.resolve([]);
                    }
                    return originalLoad.apply(this, arguments);
                };
            }
        });
    }

    /**
     * Audio fingerprinting protection
     * 
     * Adds noise to audio context to prevent fingerprinting
     */
    async protectAudio(page) {
        await page.addInitScript(() => {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            
            if (AudioContext) {
                const originalCreateAnalyser = AudioContext.prototype.createAnalyser;
                const originalCreateOscillator = AudioContext.prototype.createOscillator;
                const originalCreateDynamicsCompressor = AudioContext.prototype.createDynamicsCompressor;
                
                // Add noise to analyser
                AudioContext.prototype.createAnalyser = function() {
                    const analyser = originalCreateAnalyser.apply(this);
                    const originalGetFloatFrequencyData = analyser.getFloatFrequencyData;
                    
                    analyser.getFloatFrequencyData = function(array) {
                        originalGetFloatFrequencyData.apply(this, arguments);
                        for (let i = 0; i < array.length; i++) {
                            array[i] += Math.random() * 0.001 - 0.0005;
                        }
                    };
                    
                    return analyser;
                };
                
                // Add noise to compressor
                AudioContext.prototype.createDynamicsCompressor = function() {
                    const compressor = originalCreateDynamicsCompressor.apply(this);
                    const originalReduction = Object.getOwnPropertyDescriptor(
                        compressor.__proto__,
                        'reduction'
                    );
                    
                    if (originalReduction) {
                        Object.defineProperty(compressor, 'reduction', {
                            get: function() {
                                return originalReduction.get.apply(this) + Math.random() * 0.001;
                            }
                        });
                    }
                    
                    return compressor;
                };
            }
        });
    }

    /**
     * Hardware spoofing
     * 
     * Standardizes hardware-related properties
     */
    async protectHardware(page) {
        await page.addInitScript(() => {
            // Hardware concurrency (CPU cores)
            Object.defineProperty(navigator, 'hardwareConcurrency', {
                get: () => 4 // Standard value
            });
            
            // Device memory (GB)
            Object.defineProperty(navigator, 'deviceMemory', {
                get: () => 8 // Standard value
            });
            
            // Max touch points
            Object.defineProperty(navigator, 'maxTouchPoints', {
                get: () => 0 // Desktop
            });
            
            // Platform
            Object.defineProperty(navigator, 'platform', {
                get: () => 'Win32' // Most common
            });
        });
    }

    /**
     * Block tracking APIs
     * 
     * Disables APIs commonly used for tracking
     */
    async blockTrackingAPIs(page) {
        await page.addInitScript(() => {
            // Geolocation
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition = () => {};
                navigator.geolocation.watchPosition = () => {};
            }
            
            // Battery API
            delete navigator.getBattery;
            
            // Device orientation
            window.DeviceOrientationEvent = undefined;
            window.DeviceMotionEvent = undefined;
            
            // Ambient light sensor
            window.AmbientLightSensor = undefined;
            
            // Gamepad API
            navigator.getGamepads = () => [];
            
            // USB API
            delete navigator.usb;
            
            // Bluetooth API
            delete navigator.bluetooth;
            
            // Network information
            delete navigator.connection;
            delete navigator.mozConnection;
            delete navigator.webkitConnection;
        });
    }

    /**
     * WebGL fingerprinting protection
     * 
     * Adds noise to WebGL rendering
     */
    async protectWebGL(page) {
        await page.addInitScript(() => {
            const originalGetParameter = WebGLRenderingContext.prototype.getParameter;
            
            WebGLRenderingContext.prototype.getParameter = function(parameter) {
                // Noise for specific parameters
                if (parameter === this.RENDERER || parameter === this.VENDOR) {
                    return 'Google Inc. (Generic)';
                }
                
                if (parameter === this.VERSION || parameter === this.SHADING_LANGUAGE_VERSION) {
                    return 'WebGL 1.0 (OpenGL ES 2.0 Chromium)';
                }
                
                return originalGetParameter.apply(this, arguments);
            };
            
            // Same for WebGL2
            if (window.WebGL2RenderingContext) {
                const originalGetParameter2 = WebGL2RenderingContext.prototype.getParameter;
                
                WebGL2RenderingContext.prototype.getParameter = function(parameter) {
                    if (parameter === this.RENDERER || parameter === this.VENDOR) {
                        return 'Google Inc. (Generic)';
                    }
                    
                    if (parameter === this.VERSION || parameter === this.SHADING_LANGUAGE_VERSION) {
                        return 'WebGL 2.0 (OpenGL ES 3.0 Chromium)';
                    }
                    
                    return originalGetParameter2.apply(this, arguments);
                };
            }
        });
    }

    /**
     * Battery API protection
     * 
     * Blocks battery status (fingerprinting vector)
     */
    async protectBattery(page) {
        await page.addInitScript(() => {
            // Block Battery Status API
            if (navigator.getBattery) {
                navigator.getBattery = () => Promise.reject(new Error('Battery API blocked'));
            }
        });
    }

    // ========================================
    // ROUTE HANDLERS (Network Privacy)
    // ========================================

    /**
     * HTTPS-only mode
     * 
     * Automatically upgrades HTTP to HTTPS
     */
    async enableHTTPSOnly(page) {
        if (!this.httpsOnly) return;
        
        await page.route('**/*', route => {
            const url = route.request().url();
            
            // Upgrade HTTP to HTTPS
            if (url.startsWith('http://') && !url.includes('localhost') && !url.includes('127.0.0.1')) {
                const httpsUrl = url.replace('http://', 'https://');
                return route.continue({ url: httpsUrl });
            }
            
            route.continue();
        });
    }

    /**
     * Mixed content blocking
     * 
     * Blocks insecure resources on HTTPS pages
     */
    async blockMixedContent(page) {
        await page.route('**/*', route => {
            const pageUrl = page.url();
            const resourceUrl = route.request().url();
            
            // Block HTTP resources on HTTPS pages
            if (pageUrl.startsWith('https://') && resourceUrl.startsWith('http://')) {
                return route.abort();
            }
            
            route.continue();
        });
    }

    /**
     * Cookie isolation per domain
     * 
     * Prevents cross-site cookie tracking
     */
    async isolateCookies(context) {
        if (!this.isolateCookies) return;
        
        // Playwright doesn't support per-domain cookie isolation directly
        // But we can clear third-party cookies
        const clearThirdPartyCookies = async () => {
            const cookies = await context.cookies();
            const currentDomain = new URL(context.pages()[0]?.url() || 'about:blank').hostname;
            
            const thirdPartyCookies = cookies.filter(cookie => {
                return !cookie.domain.includes(currentDomain);
            });
            
            if (thirdPartyCookies.length > 0) {
                await context.clearCookies();
                
                // Re-add only first-party cookies
                const firstPartyCookies = cookies.filter(cookie => {
                    return cookie.domain.includes(currentDomain);
                });
                
                await context.addCookies(firstPartyCookies);
            }
        };
        
        // Clear third-party cookies periodically
        setInterval(clearThirdPartyCookies, 5000);
    }
}

module.exports = RASPPrivacy;
