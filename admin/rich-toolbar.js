(function(){
 'use strict';
 const commands=[
 ['undo','↶','Undo'],['redo','↷','Redo'],['cut','✂','Cut'],['copy','▣','Copy'],['paste','▤','Paste'],
 ['|'],['bold','B','Bold'],['italic','I','Italic'],['underline','U','Underline'],['strikeThrough','S','Strikethrough'],['|'],
 ['foreColor','A','Text color','color'],['hiliteColor','▨','Highlight','color'],['removeFormat','Tx','Clear formatting'],['|'],
 ['justifyLeft','≡','Align left','block'],['justifyCenter','≡','Align center','block'],['justifyRight','≡','Align right','block'],['justifyFull','☰','Justify','block'],
 ['insertUnorderedList','☷','Bulleted list','block'],['insertOrderedList','1.','Numbered list','block'],['outdent','⇤','Indent less','block'],['indent','⇥','Indent more','block'],['|'],
 ['createLink','↗','Hyperlink'],['unlink','⛓','Remove hyperlink'],['attachment','▧','Attach file link'],['quote','❝','Block quote','block'],['table','▦','Insert table','block'],['checklist','☑','Checklist','block'],['delete','⌫','Delete selection']
 ];
 const iconFor=(cmd,fallback)=>window.MHCarbonIcons?.[cmd]||fallback;
 const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function mount(host,{html,text,inlineOnly=false,onSave,onCancel}){
  host.innerHTML='<div class="mh-rich-shell"><div class="mh-rich-toolbar" role="toolbar" aria-label="Text formatting">'+
  '<label class="mh-rich-select"><span>Typeface</span><select data-rich-cmd="fontName" aria-label="Typeface">'+['Arial','Helvetica Neue','Georgia','Times New Roman','Verdana','Courier New','IBM Plex Sans'].map(x=>'<option>'+x+'</option>').join('')+'</select></label>'+
  '<label class="mh-rich-select"><span>Size</span><select data-rich-cmd="fontSize" aria-label="Font size">'+[[1,10],[2,13],[3,16],[4,18],[5,24],[6,32],[7,48]].map(([v,n])=>'<option value="'+v+'" '+(v===3?'selected':'')+'>'+n+' px</option>').join('')+'</select></label>'+
  commands.map(([cmd,icon,label,type])=>cmd==='|'?'<span class="mh-rich-divider" aria-hidden="true"></span>':type==='color'?'<label class="mh-rich-color" title="'+label+'"><span>'+iconFor(cmd,icon)+'</span><input data-rich-cmd="'+cmd+'" aria-label="'+label+'" type="color" value="'+(cmd==='foreColor'?'#161616':'#f1c21b')+'"></label>':'<button type="button" data-rich-cmd="'+cmd+'" title="'+label+'" aria-label="'+label+'" '+(inlineOnly&&type==='block'?'disabled':'')+(['bold','italic','underline','strikeThrough','justifyLeft','justifyCenter','justifyRight','justifyFull','insertOrderedList','insertUnorderedList'].includes(cmd)?' aria-pressed="false"':'')+'>'+iconFor(cmd,icon)+'</button>').join('')+'</div><div class="mh-rich-find"><input type="search" aria-label="Find in text" placeholder="Find in text"><button type="button" data-rich-find>Find next</button><span role="status"></span></div><div class="mh-rich-edit" role="textbox" aria-multiline="'+(!inlineOnly)+'" aria-label="Editable text" contenteditable="true"></div><div class="mh-rich-dialog" hidden></div><div class="mh-rich-footer"><span class="mh-rich-message" role="status">Select text to format. Changes apply when saved.</span><button type="button" class="iconbtn" data-rich-cancel>Cancel</button><button type="button" class="primary" data-rich-save>Apply text</button></div></div>';
  const editor=host.querySelector('.mh-rich-edit'),toolbar=host.querySelector('.mh-rich-toolbar'),message=host.querySelector('.mh-rich-message'),dialog=host.querySelector('.mh-rich-dialog');
  editor.innerHTML=html??e(text).replace(/\n/g,'<br>');let range=null,closed=false;
  const selection=()=>window.getSelection();
  function remember(){const s=selection();if(s.rangeCount&&editor.contains(s.anchorNode)&&editor.contains(s.focusNode))range=s.getRangeAt(0).cloneRange()}
  function restore(){editor.focus();const s=selection();s.removeAllRanges();if(range&&editor.contains(range.commonAncestorContainer))s.addRange(range);else{const r=document.createRange();r.selectNodeContents(editor);r.collapse(false);s.addRange(r)}}
  function refresh(){remember();for(const b of toolbar.querySelectorAll('[aria-pressed]')){let state=false;try{state=document.queryCommandState(b.dataset.richCmd)}catch{}b.setAttribute('aria-pressed',String(state))}}
  function execute(cmd,value=null){restore();document.execCommand(cmd,false,value);refresh();message.textContent='Formatting updated.'}
  function showDialog(label,fields,action){
   remember();dialog.hidden=false;dialog.innerHTML='<strong>'+e(label)+'</strong>'+fields.map(([id,l,type,v])=>'<label>'+e(l)+'<input name="'+id+'" type="'+type+'" value="'+e(v||'')+'"></label>').join('')+'<button type="button" data-apply class="primary">Insert</button><button type="button" data-close class="iconbtn">Cancel</button><span role="alert"></span>';
   dialog.querySelector('[data-close]').onclick=()=>{dialog.hidden=true;restore()};
   dialog.querySelector('[data-apply]').onclick=()=>{const data=Object.fromEntries([...dialog.querySelectorAll('input')].map(i=>[i.name,i.value]));try{action(data);dialog.hidden=true}catch(error){dialog.querySelector('[role=alert]').textContent=error.message}};
   dialog.querySelector('input')?.focus();
  }
  async function action(cmd,value){
   if(cmd==='createLink'||cmd==='attachment'){showDialog(cmd==='attachment'?'Attach a file URL':'Insert hyperlink',[['url','URL','url','https://'],['label','Link label (optional)','text','']],({url,label})=>{const safe=MHRichText.safeLink(url);if(!safe)throw Error('Enter a valid HTTPS, email, or site link.');restore();if(!selection().isCollapsed&&!label)execute('createLink',safe);else execute('insertHTML','<a href="'+e(safe)+'">'+e(label||safe)+'</a>')});return}
   if(cmd==='table'){showDialog('Insert table',[['rows','Rows (1–12)','number','2'],['cols','Columns (1–8)','number','2']],({rows,cols})=>{rows=Number(rows);cols=Number(cols);if(!Number.isInteger(rows)||!Number.isInteger(cols)||rows<1||rows>12||cols<1||cols>8)throw Error('Enter valid table dimensions.');execute('insertHTML','<table><tbody>'+Array.from({length:rows},()=>'<tr>'+Array.from({length:cols},()=>'<td>Cell</td>').join('')+'</tr>').join('')+'</tbody></table><br>')});return}
   if(cmd==='quote'){execute('formatBlock','blockquote');return}
   if(cmd==='checklist'){execute('insertHTML','<ul style="list-style-type:none"><li><input type="checkbox" aria-label="Checklist item"> Task</li></ul><br>');return}
   if(cmd==='paste'){try{const value=await navigator.clipboard.readText();execute('insertText',value)}catch{showDialog('Paste text',[['text','Paste from clipboard','text','']],d=>execute('insertText',d.text))}return}
   if(cmd==='copy'||cmd==='cut'){restore();const text=selection().toString();if(!text){message.textContent='Select text first.';return}try{await navigator.clipboard.writeText(text);if(cmd==='cut')execute('delete')}catch{execute(cmd)}message.textContent=cmd==='copy'?'Text copied.':'Text cut.';return}
   execute(cmd,value);
  }
  toolbar.addEventListener('pointerdown',ev=>{remember();if(ev.target.closest('button'))ev.preventDefault()});
  toolbar.addEventListener('click',ev=>{const b=ev.target.closest('button[data-rich-cmd]');if(b&&!b.disabled)action(b.dataset.richCmd)});
  toolbar.addEventListener('change',ev=>{const i=ev.target.closest('[data-rich-cmd]');if(i)action(i.dataset.richCmd,i.value)});
  toolbar.addEventListener('keydown',ev=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(ev.key)||ev.target.tagName==='SELECT'||ev.target.type==='color')return;const controls=[...toolbar.querySelectorAll('button:not(:disabled),select,input')];let i=controls.indexOf(ev.target);if(i<0)return;ev.preventDefault();controls[ev.key==='Home'?0:ev.key==='End'?controls.length-1:(i+(ev.key==='ArrowRight'?1:-1)+controls.length)%controls.length].focus()});
  editor.addEventListener('keyup',refresh);editor.addEventListener('mouseup',refresh);editor.addEventListener('input',refresh);
  editor.addEventListener('paste',ev=>{ev.preventDefault();execute('insertText',ev.clipboardData.getData('text/plain'))});
  editor.addEventListener('keydown',ev=>{if(inlineOnly&&ev.key==='Enter'){ev.preventDefault();execute('insertLineBreak')}});
  editor.addEventListener('click',ev=>{if(ev.target.closest('a'))ev.preventDefault();if(ev.target.matches('input[type=checkbox]'))ev.target.toggleAttribute('checked',ev.target.checked)});
  host.querySelector('[data-rich-find]').onclick=()=>{const query=host.querySelector('.mh-rich-find input').value.trim(),result=host.querySelector('.mh-rich-find [role=status]');if(!query){result.textContent='Enter text to find.';return}const walk=document.createTreeWalker(editor,NodeFilter.SHOW_TEXT);let nodes=[],n;while(n=walk.nextNode()){let start=0,idx;while((idx=n.data.toLowerCase().indexOf(query.toLowerCase(),start))>=0){nodes.push([n,idx]);start=idx+query.length}}if(!nodes.length){result.textContent='No matches';return}let next=nodes.findIndex(([n,i])=>range?.startContainer===n&&range.startOffset===i);next=(next+1)%nodes.length;const [node,i]=nodes[next];range=document.createRange();range.setStart(node,i);range.setEnd(node,i+query.length);restore();result.textContent=(next+1)+' of '+nodes.length};
  host.querySelector('[data-rich-save]').onclick=()=>{if(closed)return;closed=true;onSave(MHRichText.sanitize(editor.innerHTML,{inlineOnly}),editor.innerText)};
  host.querySelector('[data-rich-cancel]').onclick=()=>{if(closed)return;closed=true;onCancel()};
  editor.focus();const r=document.createRange();r.selectNodeContents(editor);r.collapse(false);selection().removeAllRanges();selection().addRange(r);remember();
 }
 window.MHRichToolbar={mount};
})();
