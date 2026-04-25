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
    page = context.new_page()
    
    # Navigate to LinkedIn
    print("Loading LinkedIn feed...")
    page.goto('https://www.linkedin.com/feed/', wait_until='domcontentloaded')
    time.sleep(5)
    print(f"URL: {page.url}")
    
    # Use JavaScript to find and click Start a post
    print("Triggering compose dialog via JavaScript...")
    result = page.evaluate('''() => {
        // Try multiple selectors for the start post button
        const selectors = [
            'button[data-control-name="create_post"]',
            '.share-box-feed-entry__trigger',
            'button.artdeco-button--tertiary',
            'button:has(span:contains("Start a post"))'
        ];
        
        for (let sel of selectors) {
            const btn = document.querySelector(sel);
            if (btn) {
                btn.click();
                return 'clicked: ' + sel;
            }
        }
        
        // Fallback: find by text content
        const buttons = Array.from(document.querySelectorAll('button'));
        const startBtn = buttons.find(b => b.textContent.includes('Start a post'));
        if (startBtn) {
            startBtn.click();
            return 'clicked by text';
        }
        
        return 'not found';
    }''')
    
    print(f"Click result: {result}")
    time.sleep(5)
    
    # Now try to fill the content
    print("Filling content...")
    fill_result = page.evaluate(f'''() => {{
        const editors = document.querySelectorAll('[contenteditable="true"]');
        const editor = editors[0] || document.querySelector('.ql-editor') || document.querySelector('[role="textbox"]');
        
        if (editor) {{
            // Clear existing content
            editor.innerHTML = '';
            
            // Insert new content with line breaks
            const lines = `{POST_CONTENT}`.split('\n');
            lines.forEach((line, i) => {{
                if (i > 0) editor.appendChild(document.createElement('br'));
                editor.appendChild(document.createTextNode(line));
            }});
            
            // Trigger input event
            editor.dispatchEvent(new Event('input', {{ bubbles: true }}));
            editor.dispatchEvent(new Event('change', {{ bubbles: true }}));
            
            return 'filled: ' + editor.tagName;
        }}
        
        return 'editor not found';
    }}''')
    
    print(f"Fill result: {fill_result}")
    time.sleep(2)
    
    # Screenshot
    page.screenshot(path='/home/umbrel/.openclaw/workspace-marketing/linkedin_ready.png', full_page=True)
    print("Screenshot saved to linkedin_ready.png")
    
    # Check for Post button
    has_post = page.evaluate('''() => {
        const postBtn = document.querySelector('button:has-text("Post")') ||
                       Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Post');
        return postBtn ? 'Post button found' : 'Post button not found';
    }''')
    
    print(has_post)
    
    browser.close()
    print("Done!")
