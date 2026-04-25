#!/usr/bin/env python3
"""
LinkedIn Poster via Brave CDP - Version 2 with better wait handling
"""

from playwright.sync_api import sync_playwright, expect
import time
import sys

POST_CONTENT = """I spent 7 years building systems to run my businesses and real estate portfolio.

Eventually I realized the real problem wasn't software.

It was that I had become the bottleneck.

Too much of the business depended on me:
- decisions
- follow-up
- coordination
- context
- handoffs

Meanwhile, mid-sized businesses were winning deals I should have won. Not because they were smarter. Because they had:
- systems
- follow-up
- operational memory
- execution capacity beyond one person

They had leverage. I didn't.

So I built aops.studio.

It's a custom AI execution layer for solopreneurs and lean teams who need the leverage of a bigger business — without hiring one, without handing everything to a consultant, and without locking themselves into rigid SaaS.

You keep ownership of your data, workflows, and business logic.

If you want to see where you're still the bottleneck:
→ https://aops.studio/quiz"""

def post_to_linkedin():
    with sync_playwright() as p:
        # Connect to existing Brave CDP
        print("Connecting to Brave CDP on port 9222...")
        browser = p.chromium.connect_over_cdp('http://127.0.0.1:9222')
        
        # Get first context/page
        context = browser.contexts[0] if browser.contexts else browser.new_context()
        page = context.pages[0] if context.pages else context.new_page()
        
        print(f"Connected. Current URL: {page.url}")
        
        # Navigate to LinkedIn feed
        print("Navigating to LinkedIn feed...")
        page.goto('https://www.linkedin.com/feed/', wait_until='domcontentloaded', timeout=60000)
        print(f"Loaded: {page.url}")
        time.sleep(3)
        
        # Wait for and click 'Start a post'
        print("Looking for 'Start a post' button...")
        try:
            # Try different selectors
            selectors = [
                'button:has-text("Start a post")',
                '[data-testid="composer-typeahead"]',
                '.share-box-feed-entry__trigger',
                'button[data-control-name="create_post"]'
            ]
            
            clicked = False
            for selector in selectors:
                try:
                    page.wait_for_selector(selector, timeout=5000)
                    page.click(selector)
                    print(f"Clicked using selector: {selector}")
                    clicked = True
                    break
                except:
                    continue
            
            if not clicked:
                # Try JavaScript click
                print("Trying JavaScript click...")
                page.evaluate('''() => {
                    const btn = document.querySelector('button[data-control-name="create_post"]') ||
                               Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Start a post'));
                    if (btn) btn.click();
                    return btn ? 'clicked' : 'not_found';
                }()''')
                clicked = True
                print("Clicked via JavaScript")
                
        except Exception as e:
            print(f"Error clicking Start a post: {e}")
            page.screenshot(path='/home/umbrel/.openclaw/workspace-marketing/linkedin_error.png')
            print("Error screenshot saved")
            browser.close()
            return
        
        time.sleep(3)  # Wait for compose dialog
        
        # Find and fill the text box
        print("Looking for text input...")
        text_selectors = [
            '[contenteditable="true"]',
            '.ql-editor',
            '[role="textbox"]',
            '.editor-content',
            'div[contenteditable]'
        ]
        
        filled = False
        for selector in text_selectors:
            try:
                page.wait_for_selector(selector, timeout=5000)
                page.fill(selector, POST_CONTENT)
                print(f"Filled content using: {selector}")
                filled = True
                break
            except:
                continue
        
        if not filled:
            print("Could not find text input")
            page.screenshot(path='/home/umbrel/.openclaw/workspace-marketing/linkedin_error.png')
            browser.close()
            return
        
        time.sleep(1)
        
        # Take screenshot
        page.screenshot(path='/home/umbrel/.openclaw/workspace-marketing/linkedin_ready_to_post.png')
        print("Screenshot saved to linkedin_ready_to_post.png")
        
        # Look for Post button
        print("Looking for Post button...")
        try:
            page.wait_for_selector('button:has-text("Post")', timeout=10000)
            print("Post button found - ready to publish")
            
            # Uncomment to post:
            # page.click('button:has-text("Post")')
            # print("POSTED!")
            
        except:
            print("Post button not found, but content is ready")
        
        print("Done! Check the screenshot.")
        browser.close()

if __name__ == "__main__":
    try:
        post_to_linkedin()
    except Exception as e:
        print(f"Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
