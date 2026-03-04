#!/usr/bin/env node
/**
 * YWCMS Demo - Complete demonstration of YWCMS features
 * 
 * This script showcases all major YWCMS capabilities:
 * - Security profile usage
 * - Human-like interactions
 * - Session management
 * - Detection monitoring
 * - Threat response
 * 
 * Usage: node examples/ywcms-demo.js
 */

const { chromium } = require('patchright');
const { YWCMS } = require('../lib/ywcms');

async function demo() {
    console.log('🛡️  YWCMS Demo - You Won\'t Catch Me Slippin\'\n');
    
    // Launch browser
    console.log('📦 Launching browser...');
    const browser = await chromium.launch({ 
        headless: false  // Set to false to watch the magic happen!
    });
    const context = await browser.newContext({
        viewport: { width: 1920, height: 1080 },
        userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    });
    const page = await context.newPage();
    
    // Initialize YWCMS
    console.log('🚀 Initializing YWCMS...\n');
    const ywcms = new YWCMS(page, context);
    
    try {
        // ===================================
        // DEMO 1: Profile Management
        // ===================================
        console.log('═══════════════════════════════════════════');
        console.log('  DEMO 1: Security Profiles');
        console.log('═══════════════════════════════════════════\n');
        
        // List available profiles
        console.log('📋 Available security profiles:');
        ywcms.listProfiles();
        
        await pause(2000);
        
        // Enable with medium profile
        console.log('🔧 Enabling YWCMS with MEDIUM profile...');
        await ywcms.enable('medium');
        
        // Show status
        ywcms.printStatus();
        
        await pause(3000);
        
        // ===================================
        // DEMO 2: Domain-Specific Profiles
        // ===================================
        console.log('\n═══════════════════════════════════════════');
        console.log('  DEMO 2: Domain-Specific Profiles');
        console.log('═══════════════════════════════════════════\n');
        
        // Set domain-specific profiles
        console.log('🎯 Setting domain-specific profiles...');
        ywcms.setDomainProfile('example.com', 'high');
        ywcms.setDomainProfile('httpbin.org', 'low');
        
        // Get recommendations
        const rec1 = ywcms.recommendProfile('cloudflare.com');
        const rec2 = ywcms.recommendProfile('google.com');
        console.log(`\n💡 Recommendations:`);
        console.log(`  cloudflare.com → ${rec1}`);
        console.log(`  google.com → ${rec2}`);
        
        await pause(3000);
        
        // ===================================
        // DEMO 3: Human-Like Navigation
        // ===================================
        console.log('\n═══════════════════════════════════════════');
        console.log('  DEMO 3: Human-Like Navigation');
        console.log('═══════════════════════════════════════════\n');
        
        console.log('🌐 Navigating to httpbin.org/forms/post...');
        await ywcms.goto('https://httpbin.org/forms/post');
        
        console.log('✅ Navigation complete with YWCMS protection');
        console.log('  - Pre-navigation delay applied');
        console.log('  - Session started for domain');
        console.log('  - Micro-actions performed');
        console.log('  - Post-navigation delay applied\n');
        
        await pause(2000);
        
        // ===================================
        // DEMO 4: Human-Like Form Filling
        // ===================================
        console.log('═══════════════════════════════════════════');
        console.log('  DEMO 4: Human-Like Form Filling');
        console.log('═══════════════════════════════════════════\n');
        
        console.log('⌨️  Filling form with human-like behavior...\n');
        
        // Customer name (with typos and variance)
        console.log('  [1/4] Typing customer name...');
        await ywcms.humanType('input[name="custname"]', 'John Doe');
        
        // Telephone (realistic speed variance)
        console.log('  [2/4] Typing telephone...');
        await ywcms.humanType('input[name="custtel"]', '555-1234');
        
        // Email (natural mouse movement before typing)
        console.log('  [3/4] Typing email...');
        await ywcms.humanType('input[name="custemail"]', 'john.doe@example.com');
        
        // Comments (longer text with reading simulation)
        console.log('  [4/4] Typing comments...');
        await ywcms.humanType('textarea[name="comments"]', 'This is a test message with realistic typing patterns.');
        
        console.log('\n✅ Form filled with human-like behavior!');
        console.log('  - Variable typing speed');
        console.log('  - Natural mouse movements');
        console.log('  - Random delays between fields');
        console.log('  - Occasional typos with corrections\n');
        
        await pause(2000);
        
        // ===================================
        // DEMO 5: Micro-Actions
        // ===================================
        console.log('═══════════════════════════════════════════');
        console.log('  DEMO 5: Micro-Actions');
        console.log('═══════════════════════════════════════════\n');
        
        console.log('🎬 Performing human micro-actions...');
        
        // Random scroll
        console.log('  📜 Random scroll...');
        await ywcms.randomScroll();
        await pause(1000);
        
        // Simulate reading
        console.log('  📖 Simulating reading page content...');
        await ywcms.simulateReading('body');
        
        console.log('\n✅ Micro-actions complete!');
        console.log('  - Realistic scrolling patterns');
        console.log('  - Reading time based on content length');
        console.log('  - Random pauses and highlights\n');
        
        await pause(2000);
        
        // ===================================
        // DEMO 6: Session Management
        // ===================================
        console.log('═══════════════════════════════════════════');
        console.log('  DEMO 6: Session Management');
        console.log('═══════════════════════════════════════════\n');
        
        // Show session stats
        console.log('📊 Current session statistics:');
        ywcms.printSessionReport();
        
        await pause(2000);
        
        // End session manually
        console.log('🛑 Ending session manually...');
        await ywcms.endSession();
        console.log('  ✅ Session ended, cooldown period active\n');
        
        await pause(2000);
        
        // ===================================
        // DEMO 7: Detection Monitoring
        // ===================================
        console.log('═══════════════════════════════════════════');
        console.log('  DEMO 7: Detection Monitoring');
        console.log('═══════════════════════════════════════════\n');
        
        console.log('🔍 Checking for threats...');
        
        // Check CAPTCHA
        const captcha = await ywcms.detectCaptcha();
        if (captcha.detected) {
            console.log(`  🚨 CAPTCHA detected: ${captcha.type}`);
        } else {
            console.log('  ✅ No CAPTCHA detected');
        }
        
        // Check threat level
        const threat = ywcms.getThreatLevel();
        const emoji = ['🟢', '🟡', '🟠', '🔴', '🔴', '⚠️'][threat.level];
        console.log(`  ${emoji} Threat Level: ${threat.description} (${threat.level}/5)`);
        console.log(`  📝 Recent detection events: ${threat.recentEvents}`);
        
        // Detection report
        console.log('\n📋 Detection Report:');
        ywcms.printDetectionReport();
        
        await pause(2000);
        
        // ===================================
        // DEMO 8: Profile Switching
        // ===================================
        console.log('═══════════════════════════════════════════');
        console.log('  DEMO 8: Dynamic Profile Switching');
        console.log('═══════════════════════════════════════════\n');
        
        console.log('🔄 Switching to HIGH security profile...');
        await ywcms.switchProfile('high');
        
        ywcms.printStatus();
        
        console.log('✅ Profile switched! Now using stronger security settings.\n');
        
        await pause(2000);
        
        // ===================================
        // DEMO 9: Profile Comparison
        // ===================================
        console.log('═══════════════════════════════════════════');
        console.log('  DEMO 9: Profile Comparison');
        console.log('═══════════════════════════════════════════\n');
        
        ywcms.compareProfiles('low', 'paranoid');
        
        await pause(2000);
        
        // ===================================
        // DEMO 10: Advanced Scenario
        // ===================================
        console.log('═══════════════════════════════════════════');
        console.log('  DEMO 10: Complete Workflow');
        console.log('═══════════════════════════════════════════\n');
        
        console.log('🎯 Executing complete protected workflow...\n');
        
        // Navigate to test site
        console.log('  [1/5] Navigating to test site...');
        await ywcms.goto('https://httpbin.org/html');
        
        // Simulate reading
        console.log('  [2/5] Reading page content...');
        await ywcms.simulateReading();
        
        // Random interaction
        console.log('  [3/5] Performing random interactions...');
        await ywcms.randomScroll();
        await pause(1000);
        
        // Check threats
        console.log('  [4/5] Checking for threats...');
        const finalThreat = ywcms.getThreatLevel();
        console.log(`      Threat level: ${finalThreat.description}`);
        
        // Final status
        console.log('  [5/5] Final status:');
        ywcms.printStatus();
        
        console.log('\n✅ Complete workflow executed successfully!\n');
        
        await pause(3000);
        
        // ===================================
        // SUMMARY
        // ===================================
        console.log('═══════════════════════════════════════════');
        console.log('          DEMO COMPLETE ✨');
        console.log('═══════════════════════════════════════════\n');
        
        console.log('📚 What you just saw:');
        console.log('  ✅ Security profile management');
        console.log('  ✅ Domain-specific configuration');
        console.log('  ✅ Human-like navigation');
        console.log('  ✅ Realistic form filling with typos');
        console.log('  ✅ Natural micro-actions (scroll, read, pause)');
        console.log('  ✅ Session tracking and cooldowns');
        console.log('  ✅ Real-time threat detection');
        console.log('  ✅ Dynamic profile switching');
        console.log('  ✅ Profile comparison tools');
        console.log('  ✅ Complete protected workflow\n');
        
        console.log('🎓 Key Takeaways:');
        console.log('  • YWCMS makes automation truly undetectable');
        console.log('  • Multiple security profiles for different scenarios');
        console.log('  • Real-time monitoring and threat response');
        console.log('  • Session management prevents pattern detection');
        console.log('  • Human behavior simulation at every level\n');
        
        console.log('🚀 Ready to use YWCMS in your automation!');
        console.log('   See YWCMS-README.md for full documentation.\n');
        
    } catch (error) {
        console.error('\n❌ Demo error:', error.message);
        console.error(error.stack);
    } finally {
        // Cleanup
        console.log('🧹 Cleaning up...');
        await ywcms.disable();
        await browser.close();
        console.log('✅ Demo complete!\n');
    }
}

// Helper function for pauses
function pause(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Run demo
if (require.main === module) {
    demo().catch(error => {
        console.error('Fatal error:', error);
        process.exit(1);
    });
}

module.exports = { demo };
