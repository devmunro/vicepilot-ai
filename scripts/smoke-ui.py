"""Optional local Chromium end-to-end smoke test (Python Playwright)."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import subprocess, time, os, sys, socket
from urllib.request import urlopen
root=Path(__file__).resolve().parents[1]
output=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root/'artifacts'
output.mkdir(parents=True,exist_ok=True)
with socket.socket() as sock:
    sock.bind(("127.0.0.1",0))
    port=sock.getsockname()[1]
with subprocess.Popen(['node','server.mjs'],cwd=root,env={**os.environ,'PORT':str(port),'VP_AI_ENDPOINT':'','VP_AI_MODEL':''},stdout=subprocess.DEVNULL) as server:
    try:
        for _ in range(40):
            try:
                urlopen(f'http://127.0.0.1:{port}/api/status',timeout=.5)
                break
            except Exception: time.sleep(.15)
        else: raise RuntimeError('Server was not available')
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
            page=browser.new_page(viewport={'width':1440,'height':1000},device_scale_factor=1,accept_downloads=True)
            errors=[]
            page.on('pageerror',lambda e: errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{port}/')
            expect(page.locator('#place-count')).to_have_text('3,164')
            page.wait_for_timeout(700)
            page.screenshot(path=str(output/'VicePilot-desktop.png'),full_page=True)
            page.locator('[data-question="Rail Tour"]').click()
            expect(page.locator('.answer h3')).to_have_text('Rail Tour')
            expect(page.locator('.answer')).to_contain_text('Port Gellhorn')
            page.locator('.answer [data-pick]').first.click()
            expect(page.locator('[data-position]').first).to_be_visible()
            page.locator('[data-position]').first.click()
            expect(page.locator('#position-text')).not_to_contain_text('No position')
            page.locator('[data-route-add]').first.click()
            expect(page.locator('#route-footer')).to_contain_text('1 stop')
            page.locator('[data-check]').first.click()
            expect(page.locator('#visited-count')).to_have_text('1')
            page.locator('#desktop-nav [data-tab="guide"]').click()
            page.locator('#guide-input').fill('Where is the nearest train station?')
            page.locator('#ask-form button').click()
            expect(page.locator('.answer h3')).to_have_text('Closest unvisited matches')
            page.locator('#desktop-nav [data-tab="progress"]').click()
            page.locator('#custom-title').fill('Explore after sundown')
            page.locator('#custom-note').fill('Manual test')
            page.locator('#custom-form button').click()
            expect(page.locator('#panel')).to_contain_text('Explore after sundown')
            with page.expect_download() as download:
                page.locator('#export').click()
            assert download.value.suggested_filename=='vicepilot-progress.json'
            page.reload()
            expect(page.locator('#visited-count')).to_have_text('1')
            page.locator('#desktop-nav [data-tab="progress"]').click()
            expect(page.locator('#panel')).to_contain_text('Explore after sundown')
            assert not errors, errors
            mobile=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
            mobile.goto(f'http://127.0.0.1:{port}/')
            expect(mobile.locator('#place-count')).to_have_text('3,164')
            mobile.wait_for_timeout(700)
            mobile.screenshot(path=str(output/'VicePilot-mobile.png'),full_page=False)
            assert mobile.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            mobile.locator('#mobile-nav [data-tab="guide"]').tap()
            mobile.locator('[data-question="Skyscrapers"]').tap()
            expect(mobile.locator('.answer h3')).to_have_text('Skyscraper exploration')
            browser.close()
            print('Desktop and mobile smoke tests passed; screenshots saved to',output)
    finally:
        server.terminate()
