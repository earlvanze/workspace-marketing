#!/usr/bin/env python3
"""
LinkedIn Poster via Brave CDP
Uses Playwright to connect to existing Brave browser via CDP
"""

from playwright.sync_api import sync_playwright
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
        
        # Navigate to LinkedIn compose
        print("Navigating to LinkedIn compose...")
        page.goto('https://www.linkedin.com/feed/?addEntityByCreatedPost=1', wait_until='networkidle')
        time.sleep(3)  # Explicit wait for page load
        
        # Wait for and click 'Start a post'
        print("Waiting for 'Start a post' button...")
        page.wait_for_selector('button:has-text("Start a post")', timeout=15000)
        page.click('button:has-text("Start a post")')
        print("Clicked 'Start a post'")
        time.sleep(2)  # Wait for compose dialog
        
        # Wait for compose dialog to fully load
        print("Waiting for compose dialog...")
        page.wait_for_selector('[contenteditable="true"], .ql-editor, [role="textbox"]', timeout=10000)
        
        # Type content with delay to simulate human typing
        print("Typing post content...")
        page.fill('[contenteditable="true"], .ql-editor, [role="textbox"]', POST_CONTENT)
        time.sleep(1)
        
        # Take screenshot before posting
        page.screenshot(path='/home/umbrel/.openclaw/workspace-marketing/linkedin_ready_to_post.png')
        print("Screenshot saved to linkedin_ready_to_post.png")
        
        # Look for Post button
        print("Looking for Post button...")
        page.wait_for_selector('button:has-text("Post")', timeout=10000)
        
        # Uncomment to actually post:
        # page.click('button:has-text("Post")')
        # print("Posted!")
        
        print("Ready to post. Uncomment the click line to auto-post.")
        browser.close()

if __name__ == "__main__":
    try:
        post_to_linkedin()
    except Exception as e:
        print(f"Error: {e}")
        sys.exit(1)
