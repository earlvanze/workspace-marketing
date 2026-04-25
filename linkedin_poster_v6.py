#!/usr/bin/env python3
from playwright.sync_api import sync_playwright, expect
import time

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

with sync_playwright() as p:
    print("Connecting to Brave CDP...")
    browser = p.chromium.connect_over_cdp('http://127.0.0.1:9222')
    context = browser.contexts[0] if browser.contexts else browser.new_context()
    
    # Create new page for LinkedIn compose
    page = context.new_page()
    print("Created new page")
    
    # Navigate directly to compose
    print("Navigating to LinkedIn compose...")
    page.goto('https://www.linkedin.com/feed/?addEntityByCreatedPost=1', wait_until='load', timeout=60000)
    print(f"Loaded: {page.url}")
    time.sleep(5)
    
    # Wait for Start a post button and click it
    print("Waiting for Start a post button...")
    try:
        start_btn = page.locator('button:has-text("Start a post")')
        start_btn.wait_for(state='visible', timeout=15000)
        print("Found button, clicking...")
        start_btn.click()
        time.sleep(4)
    except Exception as e:
        print(f"Button not found or click failed: {e}")
    
    # Wait for compose dialog
    print("Looking for text input...")
    try:
        # Try to find the text box
        text_box = page.locator('[contenteditable="true"]').first
        text_box.wait_for(state='visible', timeout=15000)
        print("Found text box, filling...")
        text_box.fill(POST_CONTENT)
        time.sleep(2)
        
        # Screenshot
        page.screenshot(path='/home/umbrel/.openclaw/workspace-marketing/linkedin_ready.png', full_page=True)
        print("Screenshot saved!")
        
        # Look for Post button
        post_btn = page.locator('button:has-text("Post")')
        if post_btn.count() > 0:
            print("Post button found! Ready to publish.")
            # Uncomment to auto-post:
            # post_btn.click()
            # print("POSTED!")
        
    except Exception as e:
        print(f"Error with text input: {e}")
        page.screenshot(path='/home/umbrel/.openclaw/workspace-marketing/linkedin_error.png')
        print("Error screenshot saved")
    
    browser.close()
    print("Done")
