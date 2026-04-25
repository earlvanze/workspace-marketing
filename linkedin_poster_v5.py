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
    
    # Find LinkedIn tab or create new page
    page = None
    for pge in context.pages:
        if 'linkedin.com' in pge.url:
            page = pge
            print(f"Found LinkedIn tab: {pge.url}")
            break
    
    if not page:
        print("Creating new page for LinkedIn...")
        page = context.new_page()
    
    print(f"Current page: {page.url}")
    
    # Navigate to LinkedIn feed
    if 'linkedin.com/feed' not in page.url:
        print("Navigating to LinkedIn feed...")
        page.goto('https://www.linkedin.com/feed/', wait_until='networkidle', timeout=60000)
        time.sleep(3)
    
    print(f"Now on: {page.url}")
    
    # Click Start a post
    print("Clicking Start a post...")
    try:
        page.locator('button:has-text("Start a post")').first.click(timeout=10000)
        print("Clicked!")
    except Exception as e:
        print(f"Click error: {e}")
        # Try JavaScript
        page.evaluate('''() => {
            const btns = Array.from(document.querySelectorAll('button'));
            const btn = btns.find(b => b.textContent.includes('Start a post'));
            if (btn) { btn.click(); return 'clicked'; }
            return 'not found';
        }''')
        print("Tried JavaScript click")
    
    time.sleep(4)
    
    # Fill content
    print("Filling content...")
    try:
        page.locator('[contenteditable="true"]').first.fill(POST_CONTENT, timeout=10000)
        print("Filled!")
    except Exception as e:
        print(f"Fill error: {e}")
        # Try JavaScript
        escaped_content = POST_CONTENT.replace('\\', '\\\\').replace('`', '\\`').replace('$', '\\$')
        page.evaluate(f'''() => {{
            const el = document.querySelector('[contenteditable="true"]') || 
                      document.querySelector('.ql-editor') ||
                      document.querySelector('[role="textbox"]');
            if (el) {{
                el.innerText = `{escaped_content}`;
                return 'filled';
            }}
            return 'not found';
        }}''')
        print("Tried JavaScript fill")
    
    time.sleep(2)
    
    # Screenshot
    page.screenshot(path='/home/umbrel/.openclaw/workspace-marketing/linkedin_ready.png', full_page=True)
    print("Saved screenshot to linkedin_ready.png")
    
    browser.close()
    print("Done! Check the screenshot.")
