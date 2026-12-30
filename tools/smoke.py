"""Run with Python Playwright and Chromium, locally or against the public Pages URL."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
base = sys.argv[1] if len(sys.argv)>1 else (root/'index.html').as_uri()
expected = {item['id']:item for f in (root/'data').glob('*.json')
            for item in json.loads(f.read_text(encoding='utf-8-sig'))}
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    p = browser.new_page(viewport={'width':1440, 'height':940})
    # Check the deployed site without producing traffic in the real counter.
    p.route('https://cdn.busuanzi.cc/api.php',lambda r:r.fulfill(json={'busuanzi_page_pv':231,'busuanzi_page_uv':172},headers={'Access-Control-Allow-Origin':'*'}))
    p.set_default_timeout(6500)
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.on("response",lambda r: errors.append(f'{r.status} {r.url}') if r.status>=400 else None)
    resp=p.goto(base,wait_until='load',timeout=60000)
    if base.startswith('https:'):
        assert resp and resp.status==200
    el=p.locator
    expect(el('#total')).to_have_text(str(len(expected)))
    actual = p.evaluate('window.CATALOG')
    for method in actual:
        for key,val in expected[method['id']].items():
            assert method[key]==val,method['id']
    assert len(actual)==len(expected)
    assert not p.evaluate('document.documentElement.scrollWidth > innerWidth')
    print('Catalog matches sources',len(actual))
    # Assert every method is visible on some results page, in order.
    seen=[]
    for page in range(1, (len(expected)+11)//12+1):
        if page>1: el('[aria-label="下一页"]').click()
        seen += el('#results h2 a').evaluate_all('links=>links.map(a=>a.dataset.method)')
    assert seen==[m['id'] for m in actual]
    el('[aria-label="第 1 页"]').click()
    # Exercise search, bookmarks, details, selection and persistence.
    el('#search').fill('nMn')
    el('#searchForm .go').click()
    assert el('#results h2 a').first.get_attribute('href')=='methods/nmn/'
    el('#results .pin').first.click()
    el('#results h2 a').first.click()
    expect(el('dialog')).to_be_visible()
    expect(el('dialog ol a')).to_have_count(len(expected['nmn']['refs']))
    p.keyboard.press("Escape")
    expect(el('dialog')).to_be_hidden()
    expect(el('#search')).to_have_value('nMn')
    el('.savedLink').click()
    expect(el('#extra .card')).to_have_count(1)
    p.reload()
    expect(el('#extra .card')).to_have_count(1)
    el('#extra .pin').click()
    expect(el('#extra .card')).to_have_count(0)
    el('#extra a.outline').click()
    el('[data-cat="药物补剂"]').click()
    el('#level').select_option('D')
    assert el('.card').count()>0 and el('.card').count()==el('.levelD').count()
    el('[data-view=list]').click()
    expect(el('#results.list')).to_be_visible()
    el('#search').fill('xxx没有结果xxx')
    expect(el('#results .empty')).to_be_visible()
    el('#results [data-reset]').click()
    el('[data-view=cards]').click()
    for n in [320,375,390,590,591,760,768,900,1024,1051,1221,1440,1920]:
        p.set_viewport_size({'width':n,'height':870})
        assert not p.evaluate('document.documentElement.scrollWidth > innerWidth'),n
    p.set_viewport_size({'width':390,'height':844})
    el('#menu').click()
    el('nav a[href="sources/"]').click()
    refs=set(u for x in actual for _,u in x['refs'])
    expect(el('#refList li')).to_have_count(len(refs))
    assert refs==set(el('#refList .reference').evaluate_all('links=>links.map(a=>a.getAttribute("href"))'))
    el('.refSearch input').fill('雷帕霉素')
    # Static articles can arrive well before the deferred scripts do.
    # Replay a slow script so the first save action cannot be lost.
    if base.startswith('https:'):
        import time
        def delayed_site(route):
            time.sleep(.45)
            route.continue_()
        p.route('**/site.js?v=2',delayed_site)
    el('#refList a[data-method="rapamycin"]').first.click()
    expect(el('#methodTitle')).to_contain_text('雷帕霉素')
    expect(el('.storyBody ol a')).to_have_count(len(expected['rapamycin']['refs']))
    el('.storyBody [data-save]').click()
    expect(el('#savedN')).to_have_text('1')
    if base.startswith('https:'):
        p.unroute('**/site.js?v=2', delayed_site)
    el('#menu').click()
    el('nav a[href="../../guide/"]').click()
    expect(el('.explain')).to_have_count(4)
    expect(el('#savedN')).to_have_text('1')
    el('#menu').click()
    el('nav a[href="../about/"]').click()
    expect(el('#extra h1')).to_have_text('关于长生志')
    el('.savedLink').click()
    expect(el('#extra .card h2')).to_contain_text('雷帕霉素')
    el('#extra .pin').click()
    p.goto(base+'#method/reprogramming')
    p.reload()
    expect(el('dialog')).to_be_visible()
    el('#closeArticle').click()
    expect(el('dialog')).to_be_hidden()
    expect(el('#results')).to_be_visible()
    # Read each detail by its public fragment; verify the visible citations and text.
    p.set_default_timeout(10000)
    report=p.evaluate("""async () => {
      for(const m of window.CATALOG) {
        await new Promise(resolve=>{
          window.addEventListener('hashchange',resolve,{once:true})
          location.hash='method/'+m.id
        })
        const doc=document.querySelector('dialog')
        if(!doc.open||!doc.textContent.includes(m.evidence)||!doc.textContent.includes(m.advice)) return m.id
        if(!m.refs.every(([text,url],i)=>doc.querySelectorAll('.reference')[i]?.getAttribute('href')===url)) return m.id
      }
      return true
    }""")
    assert report==True, report
    if base.startswith('https:'):
        bad=p.evaluate("""async () => {
          const urls=[...new Set(window.CATALOG.map(x=>'assets/art/'+x.art+'.webp'))]
          let bad=[]
          for(let i=0;i<urls.length;i+=8) {
            await Promise.all(urls.slice(i,i+8).map(async src=>{
              const im=new Image(); im.src=src
              try { await im.decode() } catch {bad.push(src)}
            }))
          }
          return bad
        }""")
        assert not bad,bad
    assert not errors,errors
    print('PASS',len(refs),'sources, navigation, bookmarks, search, responsive layout, details')
    browser.close()
