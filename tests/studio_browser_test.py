import json, re, copy, os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
site=json.loads(Path('site.json').read_text())
site['pages'][0]['sections'].extend([
 {'id':'test-text','type':'text','title':'A sample heading','body':'Hello world. Another line.','style':{'fontSize':16},'children':[]},
 {'id':'test-two','type':'text','title':'Second block','body':'Second text','style':{}}
])
published=[];errors=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 context=browser.new_context(viewport={'width':1440,'height':940},permissions=['clipboard-read','clipboard-write'])
 page=context.new_page()
 page.on('pageerror',lambda e:errors.append(str(e)))
 def api(route):
  req=route.request
  if req.method=='OPTIONS':route.fulfill(status=204,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS'});return
  endpoint=req.url.rsplit('/',1)[-1];res={'token':'test-token'} if endpoint=='login' else site if endpoint=='site' else {'commit':'a'*40} if endpoint=='publish' else {'versions':[]}
  if endpoint=='publish': published.append(req.post_data_json)
  route.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps(res))
 page.route('https://matthopen.yourneighbors99.workers.dev/**',api)
 page.route(re.compile(r'https://(?!matthopen\.yourneighbors99\.workers\.dev).*'),lambda r:r.abort())
 def local(route):
  from urllib.parse import urlparse,unquote
  import mimetypes
  path=Path('.'+unquote(urlparse(route.request.url).path))
  if path.is_dir(): path=path/'index.html'
  if not path.is_file(): route.fulfill(status=404,body='Not found');return
  route.fulfill(status=200,content_type=mimetypes.guess_type(str(path))[0] or 'application/octet-stream',body=path.read_bytes())
 page.route('http://127.0.0.1:8765/**',local)
 page.goto('http://127.0.0.1:8765/admin/')
 page.locator('#password').fill('mock-password')
 page.locator('#login button').click()
 expect(page.locator('body')).to_have_class(re.compile('ready'),timeout=8000)
 frame=page.frame_locator('#preview')
 expect(frame.locator('[data-id="test-text"] [data-mh-part=body]')).to_contain_text('Hello world',timeout=8000)
 page.locator('[data-section="test-text"]').click()
 page.locator('#mhRichBody').click()
 editor=page.locator('.mh-rich-edit');expect(editor).to_be_visible()
 def select(start,end):
  editor.evaluate('(el,xy)=>{const n=el.firstChild,r=document.createRange();r.setStart(n,xy[0]);r.setEnd(n,xy[1]);const s=getSelection();s.removeAllRanges();s.addRange(r);el.dispatchEvent(new MouseEvent("mouseup",{bubbles:true}))}',[start,end])
 select(0,5); page.get_by_role('button',name='Bold',exact=True).click()
 assert editor.locator('b,strong,span[style*="font-weight"]').count()>0,editor.inner_html()
 # Select second word across text nodes via TreeWalker.
 editor.evaluate("""el=>{const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const i=n.data.indexOf('world');if(i>=0){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+5);getSelection().removeAllRanges();getSelection().addRange(r);el.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));break}}}""")
 page.get_by_role('button',name='Italic',exact=True).click()
 assert editor.locator('i,em,span[style*="font-style"]').count()>0
 page.locator('[data-rich-save]').click()
 expect(frame.locator('[data-id="test-text"] .mh-rich-body')).to_contain_text('Hello world')
 expect(frame.locator('[data-id="test-text"] .mh-rich-body b, [data-id="test-text"] .mh-rich-body strong')).to_have_text('Hello')
 expect(frame.locator('[data-id="test-text"] .mh-rich-body i, [data-id="test-text"] .mh-rich-body em')).to_have_text('world')
 assert frame.locator('[data-id="test-text"] .mh-rich-body b').evaluate('(el)=>getComputedStyle(el).fontWeight') in ('700','bold')
 assert frame.locator('[data-id="test-text"] .mh-rich-body i').evaluate('(el)=>getComputedStyle(el).fontStyle')=='italic'
 print('PASS inline bold and italic persist through canvas render')
 page.locator('#undo').click()
 expect(frame.locator('[data-id="test-text"] [data-mh-part=body] b')).to_have_count(0)
 page.locator('#redo').click()
 expect(frame.locator('[data-id="test-text"] [data-mh-part=body] b')).to_have_count(1)
 print('PASS undo and redo')
 # Select heading, switch to style inspector, set weight/italic and check computed result
 frame.locator('[data-id="test-text"] [data-mh-part=heading]').click()
 page.locator('[data-vv-tab=style]').click()
 page.locator('[data-mh-style="font-weight"]').select_option('800')
 expect(frame.locator('[data-id="test-text"] [data-mh-part=heading]')).to_have_css('font-weight','800')
 page.locator('[data-mh-style="font-style"]').select_option('italic')
 expect(frame.locator('[data-id="test-text"] [data-mh-part=heading]')).to_have_css('font-style','italic')
 print('PASS whole-heading weight and italic')
 page.locator('[data-rail-tab=components]').click()
 expect(page.locator('#vvComponents')).to_be_visible()
 page.locator('#vvSearch').fill('Radix')
 expect(page.locator('[data-vv-component=radix-button]')).to_be_visible()
 page.locator('[data-rail-tab=layers]').click()
 expect(page.locator('#sections')).to_be_visible()
 print('PASS rail navigation and search')
 page.locator('#mhCraftLayers').click()
 expect(page.locator('.mh-craft-row')).to_have_count(3,timeout=8000)
 page.locator('.mh-craft-row').filter(has_text='Second block').click()
 page.get_by_role('button',name='Move up',exact=True).click()
 page.get_by_role('button',name='Apply layer order').click()
 expect(frame.locator('#site > .section').nth(1)).to_have_attribute('data-id','test-two')
 print('PASS Craft.js layer selection and move, synchronized to canvas')
 page.locator('#publish').click()
 expect(page.locator('#confirmpublish')).to_be_visible()
 page.locator('#confirmpublish').click()
 expect(page.locator('#mhPushResult')).to_contain_text('Commit created')
 assert len(published)==1
 record=next(s for s in published[0]['site']['pages'][0]['sections'] if s['id']=='test-text')
 assert 'richText' in record and '<b>Hello</b>' in record['richText']['body']['html']
 print('PASS publish payload includes rich text (mock endpoint only)')
 page.locator('#closemodal').click()
 # Desktop/mobile shell and a fresh session open work. Never call live publishing endpoints.
 page.set_viewport_size({'width':390,'height':844})
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),page.evaluate('[document.documentElement.scrollWidth,innerWidth]')
 page.set_viewport_size({'width':1440,'height':940})
 page.locator('#mhCraftLayers').click()
 expect(page.locator('.mh-craft-row')).to_have_count(3)
 source=page.locator('.mh-craft-row').filter(has_text='A sample heading')
 target=page.locator('.mh-craft-row').filter(has_text='Second block')
 source.drag_to(target,target_position={'x':15,'y':2})
 page.get_by_role('button',name='Apply layer order').click()
 expect(frame.locator('#site .section[data-id=test-two]')).to_have_count(1)
 expect(frame.locator('#site > .section').nth(1)).to_have_attribute('data-id','test-text')
 print('PASS drag interaction preserves all section identities; mobile width checked')
 page.screenshot(path='/tmp/studio-carbon-preview.png',full_page=False)
 print('PAGE ERRORS:',errors)
 assert not errors,errors
 browser.close()
