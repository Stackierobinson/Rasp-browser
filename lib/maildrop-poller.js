
/**
 * Maildrop Email Poller
 * Polls Maildrop inbox via web scraping since API is no longer available
 */

const { Logger } = require('./logger');
const logger = new Logger('maildrop-poller.js');

class MaildropPoller {
  constructor(page) {
    this.page = page;
  }

  /**
   * Poll for new emails
   * @param {string} email - Full email address (e.g., "groq_mm8gyli3@maildrop.cc")
   * @param {number} maxAttempts - Maximum polling attempts
   * @param {number} intervalMs - Interval between attempts
   */
  async pollInbox(email, maxAttempts = 30, intervalMs = 5000) {
    const username = email.split('@')[0];
    const url = `https://maildrop.cc/inbox/${username}`;
    
    logger.log(`📧 Polling Maildrop for ${email}...`);
    
    for (let i = 0; i < maxAttempts; i++) {
      try {
        // Navigate to inbox
        await this.page.goto(url, { waitUntil: 'domcontentloaded' });
        await this.wait(2000, 3000);
        
        // Check for emails
        const emails = await this.page.evaluate(() => {
          const messageElements = document.querySelectorAll('[data-cypress="message"], .message, [class*="message"]');
          if (messageElements.length === 0) return null;
          
          const firstMessage = messageElements[0];
          return {
            subject: firstMessage.querySelector('[class*="subject"]')?.textContent || '',
            from: firstMessage.querySelector('[class*="from"]')?.textContent || '',
            date: firstMessage.querySelector('[class*="date"]')?.textContent || '',
            id: firstMessage.getAttribute('data-id') || firstMessage.id || ''
          };
        });
        
        if (emails) {
          logger.log(`✓ Found email: ${emails.subject}`);
          
          // Click on first message to open it
          await this.page.click('[data-cypress="message"]:first-child, .message:first-child');
          await this.wait(2000, 3000);
          
          // Extract email content
          const content = await this.page.evaluate(() => {
            const bodyElement = document.querySelector('[class*="body"], [class*="content"], iframe');
            if (bodyElement && bodyElement.tagName === 'IFRAME') {
              // Handle iframe content
              return bodyElement.contentDocument?.body?.innerHTML || bodyElement.contentDocument?.body?.textContent || '';
            }
            return bodyElement?.innerHTML || bodyElement?.textContent || document.body.innerHTML;
          });
          
          return {
            ...emails,
            body: content,
            html: content
          };
        }
        
        logger.log(`  Attempt ${i + 1}/${maxAttempts} - no emails yet, waiting ${intervalMs/1000}s...`);
        await this.wait(intervalMs);
        
      } catch (error) {
        logger.log(`  Poll error: ${error.message}`);
        await this.wait(intervalMs);
      }
    }
    
    throw new Error('Timeout waiting for verification email');
  }

  /**
   * Extract verification link from email content
   */
  extractVerificationLink(emailData) {
    const content = (emailData.body || '') + ' ' + (emailData.html || '');
    
    // Common verification link patterns
    const patterns = [
      /https?:\/\/[^\s<>"']+(?:verify|confirm|activate|validation)[^\s<>"']*/gi,
      /https?:\/\/[^\s<>"']+token[^\s<>"']*/gi,
      /https?:\/\/[^\s<>"']+api[^\s<>"']*verify[^\s<>"']*/gi,
      /href=["']([^"']+(?:verify|confirm|activate)[^"']+)["']/gi
    ];
    
    for (const pattern of patterns) {
      const matches = content.match(pattern);
      if (matches && matches.length > 0) {
        // Clean up the link
        let link = matches[0];
        link = link.replace(/^href=["']|["']$/g, '');
        link = link.replace(/&amp;/g, '&');
        link = link.replace(/&gt;.*$/, ''); // Remove trailing garbage
        link = link.replace(/<.*$/, ''); // Remove HTML tags
        logger.log(`🔗 Found verification link: ${link.substring(0, 80)}...`);
        return link;
      }
    }
    
    // Fallback: extract any HTTPS link
    const anyLinkMatch = content.match(/https?:\/\/[^\s<>"']+/gi);
    if (anyLinkMatch && anyLinkMatch.length > 0) {
      const link = anyLinkMatch[0].replace(/[<>].*$/, '');
      logger.log(`🔗 Found generic link: ${link.substring(0, 80)}...`);
      return link;
    }
    
    throw new Error('No verification link found in email');
  }

  async wait(min, max = null) {
    const delay = max ? Math.floor(Math.random() * (max - min + 1)) + min : min;
    await new Promise(resolve => setTimeout(resolve, delay));
  }
}

module.exports = { MaildropPoller };
