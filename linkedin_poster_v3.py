#!/usr/bin/env python3
"""
LinkedIn Poster via Brave CDP - Version 3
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
        print("Connecting to Brave CDP on port 9222...")
        browser = p.chromium.connect_over_cdp('http://127.0.0.1:9222')
        
        context = browser.contexts[0] if browser.contexts else browser.new_context()
        page = context.pages[0] if context.pages else context.new_page()
        
        print(f"Connected. Current URL: {page.url}")
        
        # Make sure we're on LinkedIn
        if 'linkedin.com' not in page.url:
            print("Navigating to LinkedIn...")
            page.goto('https://www.linkedin.com/feed/', wait_until='domcontentloaded')
            time.sleep(3)
        
        print(f"Current URL: {page.url}")
        
        # Click Start a post using JavaScript
        print("Clicking 'Start a post'...")
        result = page.evaluate('''() => {
            const buttons = Array.from(document.querySelectorAll('button'));
            const startBtn = buttons.find(b => b.textContent.includes('Start a post'));
            if (startBtn) {
                startBtn.click();
                return 'clicked';
            }
            return 'not_found';
        }''')
        print(f"Click result: {result}")
        
        time.sleep(3)
        
        # Find text input
        print("Filling post content...")
        page.evaluate(f'''() => {{
            const editors = document.querySelectorAll('[contenteditable="true"], .ql-editor, [role="textbox"]');
            const editor = editors[0];
            if (editor) {{
                editor.innerHTML = `{POST_CONTENT.replace(chr(10), '\n')}`;
                return 'filled';
            }}
            return 'not_found';
        }}''')
        
        time.sleep(1)
        
        # Screenshot
        page.screenshot(path='/home/umbrel/.openclaw/workspace-marketing/linkedin_ready.png')
        print("Screenshot saved")
        
        browser.close()
        print("Done")

if __name__ == "__main__":
    post_to_linkedin()
