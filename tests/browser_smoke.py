"""Exercise the published interface at phone and desktop sizes."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import os,threading
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def exercise(page,url):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>true})")
    page.goto(url,wait_until='domcontentloaded',timeout=90000)
    page.locator('#work').wait_for(timeout=45000)
    assert page.title() and page.locator('link[rel=canonical]').count()==1
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert '0001000275' in page.locator('.filings a').get_attribute('href')
    page.get_by_role('button',name='Compare all stages',exact=False).click()
    assert page.locator('#peer').evaluate('e=>e===document.activeElement')
    first=page.locator('#pairs table').first
    assert '1,377' in first.inner_text() and '1,172' in first.inner_text()
    assert 'Definition changed' in first.inner_text()
    assert '−262' in first.inner_text()
    assert first.locator('tbody a').first.get_attribute('href').endswith('#page=36')
    page.select_option('#peer','TD Bank Group')
    assert '985' in first.inner_text()
    assert 'No row' in page.locator('#pairs table').nth(1).inner_text()
    assert 'TD Bank Group' in page.inner_text('#pairs')
    page.select_option('#sector','2')
    assert '221' in page.inner_text('#change')
    page.fill('#search','RBC')
    assert '1,172' in page.inner_text('#detail')
    page.get_by_text('Copy citation',exact=True).click()
    page.fill('#topic','mortgage')
    assert page.locator('#cases li').count()>0
    page.fill('#search','nonexistent firm')
    assert 'No matching' in page.inner_text('#detail')
    page.fill('#search','BMO')
    page.select_option('#year','2023')
    assert 'Bank of Montreal' in page.inner_text('#detail')
    page.select_option('#metric','0')
    assert '1,403' in page.inner_text('#detail')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    before=page.inner_text("#detail")
    page.click('#share')
    assert '#' in page.url
    page.reload(wait_until='domcontentloaded',timeout=90000)
    page.locator('#work').wait_for(timeout=45000)
    assert page.inner_text("#detail")==before
    page.click('#world-tab')
    page.wait_for_selector('#world-ready')
    assert page.locator('#domestic').is_hidden()
    assert '5,375' in page.inner_text('#world-results')
    assert '305,918' in page.inner_text('#world-results')
    page.select_option('#world-other','fca')
    page.select_option('#world-first','2024')
    page.select_option('#world-scale','counts')
    assert 'abroad=fca' in page.url and 'chart=counts' in page.url
    assert page.locator('.world-year').count()==2
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    before=page.inner_text('#world-chart')
    page.reload(wait_until='domcontentloaded',timeout=90000)
    page.wait_for_selector('#world-ready')
    assert page.inner_text('#world-chart')==before
    page.click('#canada-tab')
    assert page.locator('#domestic').is_visible()
    page.go_back()
    page.wait_for_selector('#world-ready')
    assert page.inner_text('#world-chart')==before
    assert not errors,errors
if __name__=='__main__':
    live=os.environ.get('LIVE_URL')
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT/'dist')))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        proxy={'server':os.environ['HTTPS_PROXY']} if live and 'HTTPS_PROXY' in os.environ else None
        browser=p.chromium.launch(proxy=proxy,executable_path=os.environ.get("CHROMIUM_PATH"))
        for width in (1280,320):
            page=browser.new_page(viewport=dict(width=width,height=880),ignore_https_errors=bool(live and proxy))
            exercise(page,live or f'http://127.0.0.1:{server.server_port}/')
            print('Passed',width,flush=True)
            page.close()
        browser.close()
    server.shutdown()
