#!/usr/bin/env python3
from playwright.sync_api import sync_playwright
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
    page = context.pages[0] if context.pages else context.new_page()
    
    print(f"Current page: {page.url}")
    
    # Click Start a post
    print("Clicking Start a post...")
    page.locator('button:has-text("Start a post")').first.click()
    time.sleep(3)
    
    # Fill content
    print("Filling content...")
    page.locator('[contenteditable="true"]').first.fill(POST_CONTENT)
    time.sleep(1)
    
    # Screenshot
    page.screenshot(path='/home/umbrel/.openclaw/workspace-marketing/linkedin_ready.png')
    print("Saved screenshot to linkedin_ready.png")
    
    browser.close()
    print("Done!")
