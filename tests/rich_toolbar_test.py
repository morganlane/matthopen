from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import re,os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 c=b.new_context(permissions=['clipboard-read','clipboard-write'],viewport={'width':1270,'height':860})
 page=c.new_page()
 html='<html><head><meta charset="utf-8"><link rel="stylesheet" href="/admin/carbon-studio.css"></head><body><div id="host"></div><script src="/rich-text.js"></script><script src="/admin/vendor/carbon-icons.js"></script><script src="/admin/rich-toolbar.js"></script></body></html>'
 def route(r):
  from urllib.parse import urlparse
  import mimetypes
  path=urlparse(r.request.url).path
  if path=='/':r.fulfill(status=200,content_type='text/html',body=html)
  else:r.fulfill(status=200,content_type=mimetypes.guess_type(path)[0],body=Path('.'+path).read_bytes())
 page.route('http://127.0.0.1:8765/**',route);page.goto('http://127.0.0.1:8765/')
 def reset(text='Alpha Beta Gamma'):
  page.evaluate("""text=>MHRichToolbar.mount(document.querySelector('#host'),{text,onSave:(html,text)=>window.result={html,text},onCancel:()=>window.cancelled=true})""",text)
 def select(text):
  page.locator('.mh-rich-edit').evaluate("""(el,text)=>{const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const i=n.data.indexOf(text);if(i>=0){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+text.length);getSelection().removeAllRanges();getSelection().addRange(r);el.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));return}}throw Error('text missing')}""",text)
 def save():
  page.locator('[data-rich-save]').click()
  return page.evaluate('window.result.html')
 def click(command):page.locator('button[data-rich-cmd="'+command+'"]').click()
 reset();select('Alpha');click('underline');assert '<u>Alpha</u>' in save()
 reset();select('Alpha');click('strikeThrough');assert '<strike>Alpha</strike>' in save() or '<s>Alpha</s>' in page.evaluate('window.result.html')
 reset();select('Alpha');page.locator('[data-rich-cmd=fontName]').select_option('Georgia');assert 'Georgia' in save()
 reset();select('Alpha');page.locator('[data-rich-cmd=fontSize]').select_option('5');assert '24px' in save()
 reset();select('Alpha');page.locator('[data-rich-cmd=foreColor]').fill('#0f62fe');assert re.search(r'15, 98, 254|#0f62fe',save())
 reset();select('Alpha');page.locator('[data-rich-cmd=hiliteColor]').fill('#f1c21b');assert 'background-color' in save()
 reset();select('Alpha');click('bold');click('removeFormat');assert '<b>' not in save()
 print('PASS font family, size, underline, strike, color, highlight and clear formatting')
 for cmd,tag in [('insertUnorderedList','ul'),('insertOrderedList','ol'),('quote','blockquote'),('justifyCenter','text-align')]:
  reset();select('Alpha');click(cmd);assert tag in save(),cmd
 reset();select('Alpha');click('indent');assert 'blockquote' in page.locator('.mh-rich-edit').inner_html() or 'margin-left' in page.locator('.mh-rich-edit').inner_html();click('outdent');assert 'blockquote' not in save()
 print('PASS lists, quote, alignment, indent and outdent')
 reset();select('Alpha');click('createLink');page.locator('.mh-rich-dialog [name=url]').fill('https://example.com');page.locator('[data-apply]').click();expect(page.locator('.mh-rich-edit a')).to_have_attribute('href','https://example.com')
 select('Alpha');click('unlink');assert 'href=' not in save()
 reset();select('Alpha');click('attachment');page.locator('.mh-rich-dialog [name=url]').fill('https://example.com/file.pdf');page.locator('.mh-rich-dialog [name=label]').fill('Document');page.locator('[data-apply]').click();assert 'https://example.com/file.pdf' in save()
 reset();click('table');page.locator('[data-apply]').click();assert page.locator('.mh-rich-edit td').count()==4;assert '<table>' in save()
 reset();click('checklist');page.locator('.mh-rich-edit input[type=checkbox]').click();out=save();assert 'type="checkbox"' in out and 'checked' in out,out
 print('PASS hyperlink, unlink, attachment URL, table, interactive checklist')
 reset();select('Alpha');click('copy');page.wait_for_timeout(150);assert page.evaluate('navigator.clipboard.readText()')=='Alpha'
 select('Beta');click('cut');page.wait_for_timeout(150);assert 'Beta' not in page.locator('.mh-rich-edit').inner_text()
 click('paste');page.wait_for_timeout(150);assert 'Beta' in page.locator('.mh-rich-edit').inner_text()
 reset();select('Alpha');click('delete');assert 'Alpha' not in page.locator('.mh-rich-edit').inner_text();click('undo');assert 'Alpha' in page.locator('.mh-rich-edit').inner_text();click('redo');assert 'Alpha' not in page.locator('.mh-rich-edit').inner_text();print('PASS copy, cut, paste, delete and editing history')
 reset('Hello world hello');page.locator('.mh-rich-find input').fill('hello');page.locator('[data-rich-find]').click();expect(page.locator('.mh-rich-find [role=status]')).to_have_text('1 of 2');page.locator('[data-rich-find]').click();expect(page.locator('.mh-rich-find [role=status]')).to_have_text('2 of 2')
 page.locator('button[data-rich-cmd=bold]').focus();page.keyboard.press('ArrowRight');assert page.locator('button[data-rich-cmd=italic]').evaluate('el=>document.activeElement===el')
 print('PASS find and keyboard navigation')
 assert page.evaluate("""MHRichText.sanitize('<script>alert(1)</script><img src="x" onerror="alert(1)"><a href="javascript:alert(1)">click</a><b>safe</b>')""")=='<a>click</a><b>safe</b>'
 reset('Carbon-style rich text editor');page.screenshot(path='/tmp/rich-toolbar-preview.png');print('PASS malicious markup rejected')
 b.close()
