from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import subprocess, time, os, socket
from urllib.request import urlopen
root=Path(__file__).resolve().parents[1]
with socket.socket() as sock:
    sock.bind(('127.0.0.1',0)); port=sock.getsockname()[1]
url=f'http://127.0.0.1:{port}/'
with subprocess.Popen(['node','server.mjs'],cwd=root,env={**os.environ,'PORT':str(port),'VP_AI_ENDPOINT':'','VP_AI_MODEL':'','VP_GEMINI_FREE_ONLY':'false'},stdout=subprocess.DEVNULL) as server:
 try:
    for _ in range(40):
        try: urlopen(url+'api/status',timeout=.5); break
        except Exception: time.sleep(.15)
    assert 'microphone=(self)' in urlopen(url).headers['Permissions-Policy']
    with sync_playwright() as p:
      browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
      for viewport in [{'width':1440,'height':960},{'width':390,'height':844}]:
        page=browser.new_page(viewport=viewport,device_scale_factor=1,is_mobile=viewport['width']==390,has_touch=viewport['width']==390)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('dialog',lambda dialog:dialog.accept())
        page.add_init_script("""window.SpeechRecognition=class {
          start(){window.testSpeech=this;this.onstart?.();}
          stop(){this.onend?.();}
          abort(){this.onend?.();}
        };""")
        page.goto(url)
        expect(page.locator('#place-count')).to_have_text('13,572',timeout=30000)
        expect(page.locator('#visible-count')).to_have_text('13,572')
        expect(page.locator('#mobile-nav [data-tab="guide"]')).to_have_count(0)
        rail=page.locator('#filters')
        coords=rail.locator('button').evaluate_all('(items)=>items.map(x=>({x:x.getBoundingClientRect().x,y:x.getBoundingClientRect().y}))')
        assert len(coords)>5 and len(set(x['x'] for x in coords))==1 and coords[1]['y']>coords[0]['y'],coords
        page.locator('#toggle-rail').click()
        expect(rail).not_to_be_visible()
        page.locator('#toggle-rail').click()
        expect(rail).to_be_visible()
        page.locator('#voice-query').fill('stunt jumps')
        page.locator('#voice-form button[type=submit]').click()
        expect(page.locator('#visible-count')).to_have_text('130')
        expect(page.locator('#voice-status')).to_contain_text('Showing Stunt jumps')
        expect(page.locator('#filters button[aria-label="Stunt jumps"]')).to_have_attribute('aria-pressed','true')
        page.locator('#voice-query').fill('show all markers')
        page.locator('#voice-form button[type=submit]').click()
        expect(page.locator('#visible-count')).to_have_text('13,572')
        page.locator('#filters button[aria-label="Stunt jumps"]').click()
        expect(page.locator('#visible-count')).to_have_text('130')
        page.locator('#zoom-in').click()
        expect(page.locator('#visible-count')).to_have_text('130')
        page.locator('#voice-query').fill('hide all markers')
        page.locator('#voice-form button[type=submit]').click()
        expect(page.locator('#visible-count')).to_have_text('0')
        page.locator('#voice-mic').click()
        expect(page.locator('#voice-mic')).to_have_attribute('aria-pressed','true')
        page.evaluate("window.testSpeech.onresult({results:[[{transcript:'show meditation'}]]})")
        expect(page.locator('#voice-query')).to_have_value('show meditation')
        expect(page.locator('#visible-count')).to_have_text('0')
        page.evaluate("window.testSpeech.onresult({results:[[{transcript:'show meditation spots'}]]})")
        expect(page.locator('#voice-query')).to_have_value('show meditation spots')
        expect(page.locator('#visible-count')).to_have_text('0')
        page.locator('#voice-mic').click()
        expect(page.locator('#voice-status')).to_contain_text('Edit your text, then Send')
        expect(page.locator('#voice-mic')).to_have_attribute('aria-pressed','false')
        page.locator('#voice-form button[type=submit]').click()
        expect(page.locator('#voice-status')).to_contain_text('Showing Meditation spots')
        assert int(page.locator('#visible-count').inner_text().replace(',',''))==11
        page.locator('#voice-mic').click()
        page.evaluate("window.testSpeech.onerror({error:'not-allowed'})")
        expect(page.locator('#voice-status')).to_contain_text('Microphone blocked')
        expect(page.locator('#voice-mic')).to_have_attribute('aria-pressed','false')
        def command(text):
            page.locator('#voice-query').fill(text)
            page.locator('#voice-form button[type=submit]').click()
        command('show all markers')
        expect(page.locator('#visible-count')).to_have_text('13,572')
        command('hide all markers')
        expect(page.locator('#visible-count')).to_have_text('0')
        command('show Waning Sands gas station')
        expect(page.locator('.location-card')).to_be_visible()
        expect(page.locator('.location-card')).to_contain_text('Waning Sands Gas Station')
        command('hide all markers')
        command('the garage')
        expect(page.locator('#visible-count')).to_have_text('57')
        command('show nearest fuel station')
        expect(page.locator('#voice-status')).to_contain_text('map centre (not PS5 position)')
        expect(page.locator('.location-card')).to_be_visible()
        command('nearest garage')
        expect(page.locator('#voice-status')).to_contain_text('Nearest petrol station')
        expect(page.locator('.location-card')).to_be_visible()
        command('the highest petrol station')
        expect(page.locator('#voice-status')).to_contain_text('elevation is not mapped')
        for phrase in ['northernist garage','northmost garage','most northern petrol station','highest petrol station on the map']:
            command(phrase)
            expect(page.locator('#voice-status')).to_contain_text('Northernmost mapped petrol station')
            expect(page.locator('.location-card')).to_contain_text('Buck Creek Country Store')
        page.locator('#voice-mic').click()
        page.evaluate("window.testSpeech.onresult({results:[[{transcript:'Uh show me the east east petrol station'}]]})")
        expect(page.locator('#voice-query')).to_have_value('Uh show me the east east petrol station')
        page.locator('#voice-mic').click()
        page.locator('#voice-form button[type=submit]').click()
        expect(page.locator('#voice-status')).to_contain_text('Easternmost mapped petrol station')
        expect(page.locator('.location-card')).to_contain_text('RON Gas - Washington Beach')
        command('show the Norfirst gas station')
        expect(page.locator('#voice-status')).to_contain_text('could not find')
        expect(page.locator('.right')).not_to_be_visible()
        command('hide all markers')
        command('mark Kingfisher A')
        expect(page.locator('#visited-count')).to_have_text('1')
        a=page.evaluate("JSON.parse(localStorage.getItem('vicepilot.v1')).completed")
        command('Kingfisher B not A')
        expect(page.locator('#voice-status')).to_contain_text('Correct tracked location')
        b=page.evaluate("JSON.parse(localStorage.getItem('vicepilot.v1')).completed")
        assert len(b)==1 and a!=b,(a,b)
        page.locator('#voice-undo').click()
        assert page.evaluate("JSON.parse(localStorage.getItem('vicepilot.v1')).completed")==a
        page.reload()
        expect(page.locator('#visited-count')).to_have_text('1')
        expect(page.locator('#visible-count')).to_have_text('13,572')
        command('next meditation spot')
        expect(page.locator('#voice-status')).to_contain_text('Next unvisited')
        expect(page.locator('.location-card')).to_be_visible()
        command('hide all markers')
        expect(page.locator('#visible-count')).to_have_text('0')
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
        page.screenshot(path=f'/tmp/vicepilot-v5-{viewport["width"]}.png')
        assert not errors,errors
        assert page.locator('.quick-strip').count()==0
        assert not page.locator('.right').is_visible()
        page.close()
      browser.close()
      print('Voice input stub + typed commands, layer clearing, correction, undo, reload, overview and layout passed on desktop and mobile.')
 finally:server.terminate()
