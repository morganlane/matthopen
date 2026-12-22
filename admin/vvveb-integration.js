/* Vvveb-inspired controls integrated into Matt Hopen Studio.
 * This adapter uses the Studio's existing section schema, history, preview and publishing.
 * It does not load a second builder engine or overwrite the site's renderer. */
(()=>{'use strict';
const $=q=>document.querySelector(q);
const categories=[
 ['Featured sections',[['Editorial hero','museumhero','▤'],['Studio feature','splitfeature','◫'],['Collection cards','artcards','▦'],['Dark statement','darkstatement','◈'],['Exhibition','exhibition','▧'],['Studio journal','journal','▤'],['Artist biography','biography','◫'],['Contact CTA','contactcta','↗'],['Creative process','process','▥'],['Inquiry','inquiry','☷'],['Gallery feature','minimalgallery','▦'],['Editorial quote','quoteeditorial','❞']]],
 ['Basic',[['Heading','heading','H₁'],['Paragraph','paragraph','☷'],['Image','image','▧'],['Link','links','↗'],['Button','button','▣'],['Quote','quote','❞'],['Divider','divider','―']]],
 ['Layout',[['Vertical group','stack','☷'],['Horizontal row','row','◫'],['12-column grid','grid','▦'],['2 columns','grid2','◫'],['3 columns','grid3','▥'],['4 columns','grid4','▥'],['4 / 8 split','splitgrid','◧'],['Cards','cards','▦'],['Section','text','▣'],['Hero','hero','▤'],['Editorial','editorial','◫'],['Gallery','gallery','▦'],['Spacer','spacer','↕']]],
 ['Media',[['Artwork','image','◩'],['Video','video','▷'],['Slideshow','gallery','▥']]],
 ['Radix Themes',[["Button","radix-button","▣"],["Badge","radix-badge","●"],["Card","radix-card","▤"],["Callout","radix-callout","ⓘ"],["Text field","radix-textfield","▭"],["Checkbox","radix-checkbox","☑"],["Switch","radix-switch","⏼"],["Slider","radix-slider","↔"],["Separator","radix-separator","―"]]],
 ['Advanced',[['Custom HTML','html','⌘'],['Navigation','links','☰']]]
];
const library=$('#vvComponents'),search=$('#vvSearch'),inspector=$('#inspector');
if(!library||!inspector)return;
function escapeHTML(t){return String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderComponents(filter=''){
 const q=filter.trim().toLowerCase();
 library.innerHTML=categories.map(([category,items])=>{
  const matches=items.filter(([name,type])=>!q||(name+' '+category+' '+type).toLowerCase().includes(q));
  if(!matches.length)return '';
  return '<details class="vv-category" '+(q||category==='Basic'||category==='Layout'||category==='Radix Themes'?'open':'')+'><summary>'+category+'</summary><div class="vv-grid">'+matches.map(([name,type,icon])=>'<button type="button" draggable="true" class="vv-component" data-vv-component="'+escapeHTML(type)+'" title="Add '+escapeHTML(name)+'"><span class="vv-icon">'+icon+'</span><small>'+escapeHTML(name)+'</small></button>').join('')+'</div></details>'
 }).join('');
 library.querySelectorAll('[data-vv-component]').forEach(btn=>{
  btn.addEventListener('click',()=>addComponent(btn.dataset.vvComponent));
  btn.addEventListener('dragstart',e=>{e.dataTransfer.setData('application/x-matt-component',btn.dataset.vvComponent);e.dataTransfer.setData('text/plain',btn.dataset.vvComponent);e.dataTransfer.effectAllowed='copy'});
 });
}
function addComponent(type){
 // Use the existing Studio section creation workflow to preserve undo and publishing.
 const add=$('#addsection2')||$('#addsection');if(!add)return;
 add.click();
 const modal=$('#modalbody');
 const btn=modal?.querySelector('[data-template="'+CSS.escape(type)+'"]');
 if(btn)btn.click();else{
  const msg=$('#status');if(msg)msg.textContent='Select a template to add it to the page';
 }
}
search.addEventListener('input',()=>renderComponents(search.value));
$('#vvExpand')?.addEventListener('click',()=>{
 const groups=[...library.querySelectorAll('details')],open=groups.some(g=>!g.open);
 groups.forEach(g=>g.open=open);
});
renderComponents();
let currentTab='content',applying=false;
const tabs=$('#vvInspectorTabs');
function classify(text,mode){
 const t=text.toLowerCase();
 if(/custom code|advanced design|page management|arrange|visibility|website layout|dimensions|spacing/.test(t))return 'advanced';
 if(/typography|alignment|color|visual layout|gallery appearance|header designs|footer designs/.test(t))return 'style';
 if(/logo & identity|upload logo|upload media|artwork|navigation links|video|content|identity/.test(t))return 'content';
 return mode==='design'?'style':'content';
}
function applyTabs(){
 if(applying)return;applying=true;
 try{
  const mode=inspector.querySelector('.eyebrow')?.textContent?.toLowerCase()||'';
  const nodes=[...inspector.children];let group='content';
  for(const node of nodes){
   if(node.classList.contains('subheading'))group=classify(node.textContent,mode);
   if(node.classList.contains('eyebrow')||node.tagName==='H2'||(node.tagName==='P'&&!node.closest('.field')))group='content';
   // Match the native inspector's content/style/advanced groups without removing event listeners.
   const explicit=node.dataset.mhTab;node.classList.toggle('vv-tab-hidden',explicit?explicit==='content-style'?currentTab==='advanced':explicit!=='all'&&explicit!==currentTab:group!==currentTab);
  }
  tabs.querySelectorAll('[data-vv-tab]').forEach(btn=>{
   btn.classList.toggle('active',btn.dataset.vvTab===currentTab);
   btn.setAttribute('aria-selected',String(btn.dataset.vvTab===currentTab));
  });
  if(!nodes.some(n=>!n.classList.contains('vv-tab-hidden'))){
   const first=nodes.find(n=>n.classList.contains('subheading'));if(first)first.classList.remove('vv-tab-hidden');
  }
 }finally{applying=false}
}
tabs.querySelectorAll('[data-vv-tab]').forEach(btn=>btn.addEventListener('click',()=>{currentTab=btn.dataset.vvTab;applyTabs()}));
const observer=new MutationObserver(mutations=>{
 if(applying)return;
 if(mutations.some(m=>m.type==='childList'&&[...m.addedNodes].some(n=>n.nodeType===1&&!n.classList?.contains('vv-tab-hidden'))))applyTabs();
});
observer.observe(inspector,{childList:true});
applyTabs();
// Dropping a component onto the preview creates a new section through the same workflow.
const preview=$('#preview');
preview?.addEventListener('load',()=>{
 try{
  const d=preview.contentDocument;
  if(!d||d.__vvComponentDrop)return;
  d.__vvComponentDrop=true;
  d.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('application/x-matt-component')){e.preventDefault();e.dataTransfer.dropEffect='copy'}});
  d.addEventListener('drop',e=>{const type=e.dataTransfer.getData('application/x-matt-component');if(!type)return;e.preventDefault();addComponent(type)});
 }catch(e){console.warn('Component drop unavailable',e)}
});
})();
