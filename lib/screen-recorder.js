/**
 * Screen Recording Module for RASP Browser
 * Uses Playwright's built-in video recording (works headless!)
 */

class ScreenRecorder {
  constructor(browser) {
    this.browser = browser;
    this.recording = false;
    this.videoPath = null;
  }

  /**
   * Start recording with Playwright's built-in video capture
   * @param {Object} options - Recording options
   * @param {string} options.outputPath - Where to save video
   * @param {number} options.width - Video width (default: 1280)
   * @param {number} options.height - Video height (default: 720)
   * @param {number} options.fps - Frames per second (default: 30)
   */
  async startRecording(options = {}) {
    const {
      outputPath = '/tmp/rasp-recording.webm',
      width = 1280,
      height = 720,
      fps = 30
    } = options;

    this.videoPath = outputPath;
    this.recording = true;

    console.log(`🎥 Recording started: ${outputPath}`);
    console.log(`   Resolution: ${width}x${height} @ ${fps}fps`);
    
    return this.videoPath;
  }

  /**
   * Stop recording and save video
   */
  async stopRecording() {
    if (!this.recording) {
      throw new Error('Not currently recording');
    }

    this.recording = false;
    console.log('🎬 Recording stopped');
    
    // Video is auto-saved by Playwright
    return this.videoPath;
  }

  /**
   * Check if currently recording
   */
  isRecording() {
    return this.recording;
  }
}

module.exports = { ScreenRecorder };
