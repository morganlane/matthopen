(()=>{'use strict';const API=(window.MATT_HOPEN_API||'').replace(/\/$/,'');const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),copy=x=>structuredClone(x),uid=()=>crypto.randomUUID(),slug=s=>String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'page';let token=sessionStorage.getItem('mh_admin_session')||'',site=null,pageId='home',sectionId=null,mode='page',undo=[],redo=[],dirty=false,modalCallback=null;const defaults={brand:'MATT HOPEN',global:{fontFamily:'Helvetica Neue',fontUrl:'https://fonts.cdnfonts.com/css/helvetica-neue-55',fontData:'',fontSize:13,lineHeight:1.5,navSize:12,sidebarWidth:245,background:'#ffffff',color:'#111111',logoUrl:'',logoWidth:170,contentWidth:1100,fullWidth:false,customCSS:''},pages:[]};const templates=[['text','Text & introduction','Simple editorial text'],['gallery','Image gallery','Grid of artwork'],['hero','Full-width hero','Large image and title'],['image','Single image','Artwork feature'],['columns','Two columns','Image and description'],['video','Video feature','Motion or film'],['html','Custom HTML','Advanced markup'],['links','Link collection','Editorial links and buttons'],['grid','Grid container','Nested 12-column layout'],['group','Group','Flow, stack or row container'],['divider','Divider','Horizontal rule'],['radix','Radix Themes','Accessible React component']];async function api(path,opts={}){return fetch(API+path,{...opts,headers:{Authorization:'Bearer '+token,...opts.headers}})}function status(s){$('#status').textContent=s}function page(){return site.pages.find(p=>p.id===pageId)||site.pages[0]}function section(){return findSection(sectionId)}function change(fn,redraw=true){const before=captureHistory();try{fn()}catch(e){restoreSnapshot(before);status('Change failed: '+e.message);return}if(hashSite(before.site)!==hashSite(site)){checkpoint(before);markDraft()}if(redraw)render()}function field(label,value,key,type='text',extra=''){return '<div class="field"><label>'+esc(label)+'</label>'+(type==='textarea'?'<textarea data-field="'+esc(key)+'">'+esc(value)+'</textarea>':type==='select'?'<select data-field="'+esc(key)+'">'+extra+'</select>':'<input data-field="'+esc(key)+'" type="'+type+'" value="'+esc(value)+'" '+extra+'>')+'</div>'}function bindFields(root,handler){root.querySelectorAll('[data-field]').forEach(el=>{let started=false;el.addEventListener('focus',()=>{started=false});el.addEventListener('input',()=>{const before=!started?captureHistory():null;handler(el.dataset.field,el.type==='number'?Number(el.value):el.type==='checkbox'?el.checked:el.value);if(before&&hashSite(before.site)!==hashSite(site)){checkpoint(before);started=true}markDraft();renderPreview()});el.addEventListener('change',()=>{renderSidebar();renderInspector()})})}function fileToBase64(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(Error('Could not read file'));reader.readAsDataURL(file)})}function demoArt(i=0){let colors=[['#e6e1d9','#c2aea0','#827f77'],['#d7dadd','#a4a6a5','#555d62'],['#e4dfd5','#b8aea2','#8d7562'],['#d8d5cf','#a7a6a0','#595a54']][i%4];let svg='<svg xmlns="http://www.w3.org/2000/svg" width="600" height="440" viewBox="0 0 600 440"><rect width="600" height="440" fill="'+colors[0]+'"/><rect x="78" y="40" width="290" height="345" fill="'+colors[1]+'" opacity=".67"/><path d="M70 320 Q180 70 340 230 T580 100 L580 440 L70 440Z" fill="'+colors[2]+'" opacity=".52"/><ellipse cx="330" cy="180" rx="78" ry="99" fill="'+colors[0]+'" opacity=".8"/><path d="M80 335 L515 105 M143 410 L490 40" stroke="'+colors[2]+'" stroke-opacity=".35" stroke-width="4"/></svg>';return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)}
function sectionDemo(type){let picture=(i)=>'<img src="'+demoArt(i)+'" alt="Placeholder artwork" style="display:block;width:100%;height:100%;object-fit:cover">';let head='<div style="font-size:8px;font-weight:700;letter-spacing:.04em;margin:0 0 5px;color:#282828">Selected works</div>',lorem='<div style="font-size:6px;line-height:1.65;color:#737373">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Curabitur in tempor metus.</div>';if(type==='gallery')return '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px">'+[0,1,2].map(picture).map(x=>'<div style="height:59px">'+x+'</div>').join('')+'</div>';if(type==='hero')return '<div style="height:65px;overflow:hidden">'+picture(0)+'</div><div style="margin-top:5px">'+head+'</div>';if(type==='image')return '<div style="height:65px;overflow:hidden">'+picture(2)+'</div>';if(type==='columns')return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div style="height:68px">'+picture(1)+'</div><div>'+head+lorem+'</div></div>';if(type==='video')return '<div style="height:68px;position:relative">'+picture(3)+'<span style="position:absolute;left:43%;top:32%;background:#fff;color:#333;border-radius:50%;width:25px;height:25px;display:grid;place-items:center;font-size:10px">▶</span></div>';if(type==='html')return '<div style="border:1px solid #ddd;padding:9px"><div style="font:700 9px Georgia,serif;margin-bottom:6px">Custom editorial layout</div>'+lorem+'</div>';return '<div style="padding:10px 2px">'+head+'<div style="font:700 15px Georgia,serif;margin-bottom:6px;letter-spacing:-.03em">Art & observation</div>'+lorem+'</div>'}
function defaultSection(type){let img=demoArt(0);return {id:uid(),type,title:({gallery:'SELECTED WORKS',hero:'NEW COLLECTION',text:'INTRODUCTION',image:'FEATURED WORK',columns:'STORY',video:'FILM',html:'CUSTOM SECTION',links:'LINKS'})[type]||'NEW SECTION',body:({text:'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Curabitur in tempor metus.',hero:'An exploration of form, light, and place.',columns:'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse potenti.'})[type]||'',image:['hero','image','columns'].includes(type)?img:'',video:'',html:'<h2>Custom section</h2><p>Edit your HTML here.</p>',images:type==='gallery'?[0,1,2].map(i=>({id:uid(),src:demoArt(i),title:'Untitled',caption:''})):[],links:type==='links'?[{text:'LEARN MORE',url:'#/about'}]:[],galleryStyle:'grid',layout:type==='gallery'?'4-4-4':'12',visibleDesktop:true,visibleMobile:true,autoplay:false,style:{fontSize:13,lineHeight:1.5,weight:400,align:'left',color:'',background:'',paddingTop:0,paddingRight:0,paddingBottom:0,paddingLeft:0,marginTop:0,marginBottom:36,maxWidth:1100,width:100,gap:20,imageFit:'contain',minHeight:0}}}
const outlineCollapsed=new Set();
function outlineVisible(list,depth=0){return list.flatMap(s=>[{s,depth},...(!outlineCollapsed.has(s.id)?outlineVisible(s.children||[],depth+1):[])])}
function renderSidebar(){
 const p=page();
 for(let parent=parentSection(sectionId,p);parent;parent=parentSection(parent.id,p))outlineCollapsed.delete(parent.id);
 $('#pages').innerHTML=site.pages.map((x,i)=>'<div class="navitem '+(x.id===p.id?'active':'')+'" data-page="'+esc(x.id)+'" draggable="true"><span class="pagehandle" title="Drag to reorder pages">⠿</span><span class="symbol">▤</span><span class="grow">'+esc(x.name)+'</span><span class="muted">'+(i+1)+'</span></div>').join('');

 $('#sections').innerHTML=outlineVisible(p.sections).map(({s:x,depth},i)=>'<div class="mh-section-row" data-outline-row="'+esc(x.id)+'" style="margin-left:'+Math.min(depth,5)*11+'px">'+(x.children?.length?'<button type="button" class="mh-tree-toggle" data-tree-toggle="'+esc(x.id)+'" aria-label="Toggle nested components" aria-expanded="'+(!outlineCollapsed.has(x.id))+'">'+(outlineCollapsed.has(x.id)?'›':'⌄')+'</button>':'<span class="mh-tree-spacer"></span>')+'<button class="sectionitem '+(x.id===sectionId&&(mode==='section'||mode==='element')?'active':'')+'" data-section="'+esc(x.id)+'"><span class="symbol">'+({gallery:'▦',hero:'▧',text:'≡',image:'▧',columns:'▥',video:'▷',html:'⌘',links:'↗',grid:'▦',group:'⊞',divider:'―'}[x.type]||'◻')+'</span><span class="grow" title="'+esc(x.label||x.title||x.type)+'">'+esc(x.label||x.title||x.type)+'</span><span class="muted mh-tree-count">'+(x.children?.length||'')+'</span></button><button type="button" class="mh-section-delete" data-delete-section="'+esc(x.id)+'" title="Delete '+esc(x.label||x.title||x.type)+'" aria-label="Delete '+esc(x.label||x.title||x.type)+'">🗑</button></div>').join('')||'<p class="muted" style="padding:0 12px;font-size:11px">No sections yet</p>';
 $('#sections').querySelectorAll('[data-tree-toggle]').forEach(el=>el.onclick=()=>{const id=el.dataset.treeToggle;if(outlineCollapsed.has(id))outlineCollapsed.delete(id);else outlineCollapsed.add(id);renderSidebar()});
 $('#sections').querySelectorAll('[data-outline-row]').forEach(row=>{
  const zone=e=>{const r=row.getBoundingClientRect(),p=(e.clientY-r.top)/Math.max(1,r.height);return p<.27?'before':p>.73?'after':'inside-after'};
  const clear=()=>{delete row.dataset.dropZone};
  row.ondragover=e=>{if(!e.dataTransfer.types.includes('application/x-matt-grid')&&!e.dataTransfer.types.includes('application/x-matt-component'))return;e.preventDefault();e.stopPropagation();row.dataset.dropZone=zone(e)};
  row.ondragleave=e=>{if(!row.contains(e.relatedTarget))clear()};
  row.ondrop=e=>{const raw=e.dataTransfer.getData('application/x-matt-grid'),preset=e.dataTransfer.getData('application/x-matt-component');if(!raw&&!preset)return;e.preventDefault();e.stopPropagation();const where=zone(e);clear();let ref=null;try{if(raw)ref=JSON.parse(raw)}catch{return}const plan=dropPlan(row.dataset.outlineRow,where,ref);if(!plan)return status('Choose a different destination');change(()=>moveToDrop(ref,preset,plan,1))}
 });

 $('#pages').querySelectorAll('[data-page]').forEach(el=>{
   el.onclick=e=>{if(e.target.closest('.pagehandle'))return;pageId=el.dataset.page;sectionId=null;mode='page';render()};
   el.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',el.dataset.page);e.dataTransfer.effectAllowed='move';el.classList.add('dragging')});
   el.addEventListener('dragend',()=>el.classList.remove('dragging'));
   el.addEventListener('dragover',e=>{e.preventDefault();el.classList.add('drop-target')});
   el.addEventListener('dragleave',()=>el.classList.remove('drop-target'));
   el.addEventListener('drop',e=>{e.preventDefault();const from=e.dataTransfer.getData('text/plain'),to=el.dataset.page;el.classList.remove('drop-target');if(!from||from===to)return;change(()=>{const i=site.pages.findIndex(x=>x.id===from),j=site.pages.findIndex(x=>x.id===to);if(i<0||j<0)return;site.pages.splice(j,0,site.pages.splice(i,1)[0])})});
 });
 $('#sections').querySelectorAll('[data-section]').forEach(el=>{el.onclick=()=>{sectionId=el.dataset.section;mode='section';render()};el.draggable=true;el.title='Click to edit; drag before, after or inside';el.addEventListener('dragstart',e=>{e.dataTransfer.setData('application/x-matt-grid',JSON.stringify({page:page().id,section:el.dataset.section,kind:'section'}));e.dataTransfer.effectAllowed='move'})});
 $('#sections').querySelectorAll('[data-delete-section]').forEach(el=>el.onclick=e=>{e.preventDefault();e.stopPropagation();const id=el.dataset.deleteSection;const item=findSection(id);confirmDialog('Delete section?','Remove '+(item?.title||item?.type||'this section')+' from this page?',()=>change(()=>{removeSection(id)}))});
 $('#design').classList.toggle('active',mode==='design');$('#settings').classList.toggle('active',mode==='page');
 $('#canvasname').textContent=p.name;const route=$('#canvasroute');if(route)route.textContent='/'+p.id;$('#breadcrumb').textContent=p.name+' / '+((mode==='section'||mode==='element')?(section()?.title||'Selected item'):mode==='design'?'Design':'Pages')
}
function palette(label,key,value){const v=/^#[0-9a-f]{6}$/i.test(String(value||''))?value:'#ffffff';return '<div class="palettefield"><label>'+esc(label)+'</label><input class="swatch" aria-label="'+esc(label)+'" type="color" data-field="'+esc(key)+'" value="'+v+'"></div>'}
function presetCards(kind,current){const variants=kind==='header'?['classic','minimal','centered','split','stacked']:['minimal','line','dark','columns','centered'];return '<div class="subheading">'+(kind==='header'?'▤ Header designs':'▱ Footer designs')+'</div><div class="layoutchoices">'+variants.map((v,i)=>{const bars=kind==='header'?(i===0?'<i style="width:20%;height:100%;background:#a5a5a0"></i><i style="flex:1;height:35%;background:#ddd"></i>':i===2?'<i style="width:45%;height:25%;margin:auto;background:#aaa"></i>':i===4?'<i style="width:100%;height:30%;background:#aaa"></i><i style="width:100%;height:20%;background:#ddd"></i>':'<i style="width:25%;height:35%;background:#aaa"></i><i style="flex:1;height:35%;background:#ddd"></i>'):(i===2?'<i style="width:100%;height:100%;background:#444"></i>':i===3?'<i style="width:46%;height:35%;background:#aaa"></i><i style="width:46%;height:35%;background:#aaa"></i>':'<i style="width:100%;height:15%;background:#aaa"></i>');return '<button type="button" class="layoutchoice '+(current===v?'active':'')+'" data-preset="'+kind+':'+v+'" title="'+esc(v)+'"><div class="layoutpreview" style="flex-wrap:wrap;align-content:center">'+bars+'</div></button>'}).join('')+'</div>'}
function layoutChoices(current){return '<div class="subheading">▦ Visual layout</div><div class="layoutchoices">'+[['12',[12]],['6-6',[6,6]],['4-4-4',[4,4,4]],['8-4',[8,4]],['4-8',[4,8]],['3-3-3-3',[3,3,3,3]]].map(([v,parts])=>'<button type="button" class="layoutchoice '+(current===v?'active':'')+'" data-layout="'+v+'" title="Change column proportions"><div class="layoutpreview">'+parts.map(n=>'<i style="flex:'+n+'"></i>').join('')+'</div></button>').join('')+'</div>'}
function renderInspector(){
if(mode==='element'&&renderElementInspector())return;
const p=page(),s=section(),g=site.global;let html='';
const select=(label,key,value,options)=>'<div class="field"><label>'+esc(label)+'</label><select data-field="'+esc(key)+'">'+options.map(([v,t])=>'<option value="'+esc(v)+'" '+(String(v)===String(value)?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></div>';
const toggle=(label,key,value)=>'<div class="field"><label><input type="checkbox" data-field="'+esc(key)+'" '+(value?'checked':'')+'>'+esc(label)+'</label></div>';
const unit=(label,key,value)=>field(label,value,key,'number');
if(mode==='design'){
html='<div class="eyebrow">Global settings</div><h2>Brand & design</h2><p>These settings control the actual website, across every page.</p><div class="subheading">Logo & identity</div>'+field('Website / logo text',site.brand,'brand')+field('Logo image URL',g.logoUrl||'','logoUrl')+(g.logoUrl?'<img class="media-preview" src="'+esc(g.logoUrl)+'" alt="Current logo">':'')+unit('Logo width · px',g.logoWidth??170,'logoWidth')+presetCards('header',g.headerVariant||'classic')+presetCards('footer',g.footerVariant||'minimal')+field('Footer text',g.footerText||'© Matt Hopen','footerText')+'<div class="subheading">Typography</div>'+field('Font family',g.fontFamily||'Helvetica Neue','fontFamily')+field('Font stylesheet URL',g.fontUrl||'','fontUrl')+'<div class="split">'+unit('Body font · px','fontSize',g.fontSize??13)+unit('Line height','lineHeight',g.lineHeight??1.5)+'</div>'+unit('Navigation font · px','navSize',g.navSize??12)+'<div class="subheading">Colors</div><div class="split">'+palette('Background', 'background',g.background||'#ffffff')+palette('Text color','color',g.color||'#111111')+'</div><div class="subheading">Website layout</div><div class="split">'+unit('Sidebar width · px','sidebarWidth',g.sidebarWidth??245)+unit('Content width · px','contentWidth',g.contentWidth??1100)+'</div>'+toggle('Full-width content','fullWidth',g.fullWidth)+'<div class="subheading">Advanced design</div>'+field('Custom CSS · live site-wide styling',g.customCSS||'','customCSS','textarea')+'<div class="media-note">Use CSS selectors such as .site-sidebar, .site-nav a, .section, .tiles and .site-main. This CSS also applies to your public website.</div>';
}else if(mode==='section'&&s){
const st=s.style||{};html='<div class="eyebrow">Edit section / '+esc(s.type)+'</div><h2>'+esc(s.label||s.title||'Untitled')+'</h2><p>Every change is reflected in the actual website preview.</p>'+select('Section type','type',s.type,templates.map(t=>[t[0],t[1]]))+field('Layer name',s.label||'','label')+field('Heading',s.title||'','title')+select('Semantic heading','headingTag',s.headingTag||'h1',['h1','h2','h3','h4','h5','h6'].map(v=>[v,v.toUpperCase()]));
if(['text','hero','image','columns','video','group','grid'].includes(s.type))html+=field('Body copy',s.body||'','body','textarea')+'<div data-mh-tab="content"><button type="button" class="smallbutton mh-edit-rich" id="mhRichHeading">Format heading</button><button type="button" class="smallbutton mh-edit-rich" id="mhRichBody">Format body</button></div>';html+='<div class="subheading">Text colors</div><div class="split">'+palette('Title','style:titleColor',st.titleColor||g.color||'#111111')+palette('Description','style:bodyColor',st.bodyColor||g.color||'#111111')+'</div>';
if(['hero','image','columns'].includes(s.type))html+='<div class="subheading">Artwork image</div>'+field('Image URL',s.image||'','image')+field('Alternative text',s.imageAlt||'','imageAlt')+(s.image?'<img class="media-preview" src="'+esc(s.image)+'" alt="Section artwork">':'');
if(s.type==='video')html+='<div class="subheading">Video</div>'+field('Video file URL',s.video||'','video')+toggle('Autoplay · muted & loop','autoplay',s.autoplay);
if(s.type==='radix'){
 const opts=(values)=>values.map(v=>[v,v[0].toUpperCase()+v.slice(1)]);
 html+='<div data-mh-tab="content"><div class="subheading">Radix content</div>'+select('Component','radixKind',s.radixKind||'button',Object.entries(radixDefaults).map(([k,v])=>[k,v.label.replace('Radix ','')]))+field('Supporting copy / placeholder',s.body||'','body','textarea')+field('Button destination URL',s.radixUrl||'','radixUrl')+toggle('Initially checked', 'radixChecked',!!s.radixChecked)+unit('Slider initial value (0–100)','radixValue',s.radixValue??50)+'</div>'+
 '<div data-mh-tab="style"><div class="subheading">Radix theme</div>'+select('Accent color','radixColor',s.radixColor||'gray',opts(['gray','gold','bronze','brown','yellow','amber','orange','tomato','red','ruby','crimson','pink','plum','purple','violet','iris','indigo','blue','cyan','teal','jade','green','grass','lime','mint','sky']))+select('Appearance','radixAppearance',s.radixAppearance||'light',opts(['light','dark']))+select('Radius','radixRadius',s.radixRadius||'medium',opts(['none','small','medium','large','full']))+select('Size','radixSize',s.radixSize||'2',[['1','Small'],['2','Medium'],['3','Large']])+select('Variant (where supported)','radixVariant',s.radixVariant||'solid',opts(['solid','soft','surface','outline','ghost','classic']))+'</div>';
}
if(s.type==='html')html+='<div class="subheading">Custom code</div>'+field('HTML markup',s.html||'','html','textarea')+'<div class="media-note">Only add HTML from sources you trust. Custom code can change the public website.</div>';
if(s.type==='gallery'){
html+='<div class="subheading">Gallery appearance</div>'+select('Gallery layout','galleryStyle',s.galleryStyle||'grid',[['grid','Classic grid'],['masonry','Masonry columns'],['filmstrip','Horizontal filmstrip'],['large','Full-width artwork'],['compact','Compact grid']])+'<div class="subheading">Artwork & links ('+(s.images||[]).length+')</div><div id="galleryfields">'+(s.images||[]).map((im,i)=>'<div style="border:1px solid #eee;padding:11px;border-radius:8px;margin-bottom:10px"><div style="display:flex;align-items:center;gap:10px;margin-bottom:9px"><img src="'+esc(im.src)+'" style="width:48px;height:48px;object-fit:cover;background:#eee" onerror="this.style.opacity=.3"><strong>Artwork '+(i+1)+'</strong><button class="smallbutton danger" data-remove="'+i+'" style="margin-left:auto">Remove</button></div>'+field('Image URL',im.src||'','image:'+i)+field('Artwork title',im.title||'','caption:'+i)+field('Description',im.caption||'','description:'+i)+'</div>').join('')+'</div><button class="smallbutton" id="addimage">+ Add image URL</button>';
}
if(s.type==='links'){html+='<div class="subheading">Navigation links</div>'+(s.links||[]).map((link,i)=>'<div style="padding:10px;border:1px solid #eee;border-radius:8px;margin-bottom:10px">'+field('Label',link.text||'','linktext:'+i)+field('Destination URL',link.url||'','linkurl:'+i)+select('Appearance','linkappearance:'+i,link.appearance||'text',[['text','Text link'],['button','Solid button'],['outline','Outline button']])+'<button class="smallbutton danger" data-removelink="'+i+'">Remove link</button></div>').join('')+'<button class="smallbutton" id="addlink">+ Add link</button>'}
html+=layoutChoices(s.layout||(s.type==='gallery'?'4-4-4':'12'))+'<div class="subheading">Visibility</div><div class="visibilitychoices"><label><input type="checkbox" data-field="visibleDesktop" '+(s.visibleDesktop!==false?'checked':'')+'>▣ Desktop</label><label><input type="checkbox" data-field="visibleMobile" '+(s.visibleMobile!==false?'checked':'')+'>▯ Mobile</label></div><div class="subheading">Typography & alignment</div><div class="split">'+unit('Font size · px','style:fontSize',st.fontSize??13)+unit('Line height','style:lineHeight',st.lineHeight??1.5)+'</div><div class="split">'+unit('Heading size · px','style:titleSize',st.titleSize??0)+unit('Body size · px','style:bodySize',st.bodySize??0)+'</div>'+select('Heading weight','style:titleWeight',st.titleWeight??500,[[300,'Light'],[400,'Regular'],[500,'Medium'],[600,'Semibold'],[700,'Bold']])+'<div class="split">'+select('Font weight','style:weight',st.weight??400,[[300,'Light'],[400,'Regular'],[500,'Medium'],[600,'Semibold'],[700,'Bold']])+select('Text alignment','style:align',st.align||'left',[['left','Left'],['center','Center'],['right','Right']])+'</div><div class="subheading">Spacing</div><div class="split">'+unit('Padding top','style:paddingTop',st.paddingTop??0)+unit('Padding right','style:paddingRight',st.paddingRight??0)+unit('Padding bottom','style:paddingBottom',st.paddingBottom??0)+unit('Padding left','style:paddingLeft',st.paddingLeft??0)+'</div><div class="split">'+unit('Margin top','style:marginTop',st.marginTop??0)+unit('Margin bottom','style:marginBottom',st.marginBottom??36)+'</div><div class="subheading">Dimensions</div><div class="split">'+unit('Width · %','style:width',st.width??100)+unit('Maximum width · px','style:maxWidth',st.maxWidth??1100)+unit('Minimum height · px','style:minHeight',st.minHeight??0)+unit('Image width · %','style:imageWidth',st.imageWidth??100)+unit('Gallery gap · px','style:gap',st.gap??20)+'</div>'+select('Image fit','style:imageFit',st.imageFit||'contain',[['contain','Show full image'],['cover','Crop to fill']])+'<div class="subheading">Section colors</div><div class="split">'+palette('Text color','style:color',st.color||'#111111')+palette('Background','style:background',st.background||'#ffffff')+'</div><div class="subheading">Arrange</div><div class="bottomactions"><button class="smallbutton" id="moveup">↑ Move up</button><button class="smallbutton" id="movedown">↓ Move down</button></div><div class="bottomactions"><button class="smallbutton" id="duplicate">Duplicate</button><button class="smallbutton danger" id="deletesection">Delete section</button></div>';
}else{
html='<div class="eyebrow">Page settings</div><h2>'+esc(p.name)+'</h2><p>This page is linked to the exact public website navigation.</p>'+field('Page name',p.name,'pageName')+field('URL slug',p.id,'pageId')+'<div class="subheading">Page sections</div><p>'+flattenSections(p.sections).length+' section'+(flattenSections(p.sections).length===1?'':'s')+'.</p><button class="smallbutton" id="inspectoradd">+ Add section</button><div class="subheading">Page management</div><button class="smallbutton danger" id="deletepage">Delete page</button>';
}
if(mode==='design')html+='<div class="subheading">Upload logo</div><label class="media-upload"><span>↑ Upload logo image</span><small>PNG, JPG, WebP, SVG · saved to GitHub</small><input type="file" id="assetUpload" accept="image/*" hidden></label>';
else if(mode==='section'&&s&&['gallery','image','hero','columns','video'].includes(s.type))html+='<div class="subheading">Upload media</div><label class="media-upload"><span>↑ Upload '+(s.type==='video'?'video':'image'+(s.type==='gallery'?'s':''))+'</span><small>Choose files · '+(s.type==='video'?'MP4, WebM, MOV':'JPG, PNG, WebP, GIF, SVG')+' · 5 MB max</small><input type="file" id="assetUpload" accept="'+(s.type==='video'?'video/mp4,video/webm,video/quicktime':'image/*')+'" '+(s.type==='gallery'?'multiple':'')+' hidden></label><div class="media-note">Or paste a direct file URL above. Files upload to GitHub.</div><div id="uploadStatus" class="media-note" role="status"></div>';
const el=$('#inspector');el.innerHTML=html;
if(mode==='section'&&s){const ref={page:p.id,kind:'section',section:s.id},info={selector:'#site .section[data-id="'+CSS.escape(s.id)+'"]'};el.insertAdjacentHTML('beforeend',styleInspectorHTML(info,ref));bindStyleInspector(el,info,ref)}else if(mode==='page'){const ref={page:p.id,kind:'page'};el.insertAdjacentHTML('beforeend','<div data-mh-tab="content-style" class="mh-full-inspector">'+gridInspectorHTML(ref)+'</div>');bindGridInspector(el,ref)}
bindFields(el,(key,val)=>{dirty=true;if(mode==='design'){if(key==='brand')site.brand=val;else g[key]=val}else if(mode==='section'&&s){if(key.startsWith('style:')){s.style??={};s.style[key.slice(6)]=val}else if(key.startsWith('image:'))s.images[+key.split(':')[1]].src=val;else if(key.startsWith('caption:'))s.images[+key.split(':')[1]].title=val;else if(key.startsWith('description:'))s.images[+key.split(':')[1]].caption=val;else if(key.startsWith('linktext:'))s.links[+key.split(':')[1]].text=val;else if(key.startsWith('linkurl:'))s.links[+key.split(':')[1]].url=val;else if(key.startsWith('linkappearance:'))s.links[+key.split(':')[1]].appearance=val;else if(key==='headingTag')updateHeadingTag(s,val);else if(key==='type'){const fresh=defaultSection(val);const oldStyle=s.style;s.type=val;s.image=fresh.image;s.images=fresh.images;s.video=fresh.video;s.html=fresh.html;s.links=fresh.links;s.body=fresh.body;s.title=fresh.title;s.style={...oldStyle,...fresh.style};setTimeout(()=>render(),0)}else s[key]=val}else if(key==='pageName')p.name=val;else if(key==='pageId'){let id=slug(val);if(!site.pages.some(x=>x!==p&&x.id===id)){p.id=id;pageId=id}}});
el.querySelector('#mhRichHeading')?.addEventListener('click',()=>editRichText({page:p.id,section:s.id,kind:'heading'}));el.querySelector('#mhRichBody')?.addEventListener('click',()=>editRichText({page:p.id,section:s.id,kind:'body'}));
el.querySelectorAll('[data-layout]').forEach(btn=>btn.onclick=()=>change(()=>{s.layout=btn.dataset.layout}));
el.querySelectorAll('[data-preset]').forEach(btn=>btn.onclick=()=>{const [kind,value]=btn.dataset.preset.split(':');change(()=>{g[kind==='header'?'headerVariant':'footerVariant']=value})});
const picker=el.querySelector('#assetUpload');if(picker)picker.onchange=async()=>{const files=[...picker.files],out=el.querySelector('#uploadStatus');for(const file of files){if(file.size>5*1024*1024){status(file.name+' exceeds the 5 MB limit');continue}if(out)out.textContent='Uploading '+file.name+'…';try{const data=await fileToBase64(file),r=await api('/upload',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({filename:file.name,mime:file.type,data})}),j=await r.json();if(!r.ok)throw Error(j.error||'Upload failed');change(()=>{if(mode==='design')g.logoUrl=j.url;else if(s.type==='gallery')s.images.push({id:uid(),src:j.url,title:file.name.replace(/\.[^.]+$/,''),caption:''});else if(s.type==='video')s.video=j.url;else s.image=j.url});status('Uploaded '+file.name+' · Publish to update website')}catch(err){status('Upload failed: '+err.message);if(out)out.textContent=err.message;return}}};
el.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>change(()=>s.images.splice(+b.dataset.remove,1)));
el.querySelectorAll('[data-removelink]').forEach(b=>b.onclick=()=>change(()=>s.links.splice(+b.dataset.removelink,1)));
const addImage=el.querySelector('#addimage');if(addImage)addImage.onclick=()=>change(()=>s.images.push({id:uid(),src:'',title:'Untitled',caption:''}));
const addLink=el.querySelector('#addlink');if(addLink)addLink.onclick=()=>change(()=>s.links.push({text:'New link',url:'#/home'}));
const add=el.querySelector('#inspectoradd');if(add)add.onclick=showTemplates;
const del=el.querySelector('#deletesection');if(del)del.onclick=()=>confirmDialog('Delete section?','This removes the selected section.',()=>change(()=>{removeSection(s.id)}));
const dup=el.querySelector('#duplicate');if(dup)dup.onclick=()=>duplicateSection(s.id);
['up','down'].forEach(dir=>{const b=el.querySelector('#move'+dir);if(b)b.onclick=()=>moveSection(s.id,dir==='up'?-1:1)});

const dp=el.querySelector('#deletepage');if(dp)dp.onclick=()=>{if(site.pages.length===1)return status('Keep at least one page');confirmDialog('Delete page?','This removes the page and all sections.',()=>change(()=>{site.pages=site.pages.filter(x=>x!==p);pageId=site.pages[0].id}))};
}
function previewHTML(){let g=site.global,p=page(),font=esc(g.font||'Helvetica Neue'),color=esc(g.color||'#161616'),bg=esc(g.background||'#fff');let content=p.sections.map(s=>{let st=s.style||{},pad=Math.max(0,Math.min(180,Number(st.padding??28))),gap=Math.max(0,Math.min(90,Number(st.gap??20))),c=esc(st.color||color),b=esc(st.background||bg),style='padding:'+pad+'px;background:'+b+';color:'+c+';';let title=s.title?'<h2>'+esc(s.title)+'</h2>':'';let img=u=>u?'<img src="'+esc(u)+'" alt="Artwork image" loading="lazy" onerror="this.outerHTML=\'<div class=&quot;placeholder&quot;>Image unavailable · replace URL or upload a file</div>\'">':'<div class="placeholder"><div class="placeholderart"><img src="'+demoArt(0)+'" alt="Sample placeholder image"></div><div style="padding:14px">Placeholder image · click this section to upload artwork</div></div>';let body='<p>'+esc(s.body||'')+'</p>';if(s.type==='gallery')body='<div class="gallery" style="grid-template-columns:repeat('+Math.max(1,Math.min(6,Number(st.columns||3)))+',minmax(0,1fr));gap:'+gap+'px">'+((s.images||[]).length?s.images:[{src:'',title:'Sample artwork 01'},{src:'',title:'Sample artwork 02'},{src:'',title:'Sample artwork 03'}]).map((im,i)=>'<figure>'+(!im.src?'<img src="'+demoArt(i)+'" alt="Sample artwork">':img(im.src))+'<figcaption>'+esc(im.title||'')+'</figcaption></figure>').join('')+'</div>';else if(s.type==='hero'||s.type==='image')body=img(s.image)+body;else if(s.type==='columns')body='<div class="cols">'+img(s.image)+'<div>'+body+'</div></div>';else if(s.type==='video')body=s.video?'<video controls playsinline src="'+esc(s.video)+'"></video>':'<div class="placeholder">Add a video URL</div>';else if(s.type==='html')body='<div class="placeholder">Custom HTML section · edit markup in the inspector</div>';return '<section data-id="'+esc(s.id)+'" class="section '+(s.id===sectionId&&mode==='section'?'selected':'')+'" style="'+style+'">'+title+body+'</section>'}).join('')||'<div class="empty">This page is empty. Add your first section to begin.</div>';return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="'+esc(g.fontUrl||'')+'"><style>*{box-sizing:border-box}body{margin:0;background:'+bg+';color:'+color+';font:13px/1.55 "'+font+'",Helvetica,Arial,sans-serif}.side{position:fixed;left:0;top:0;bottom:0;width:'+Math.max(120,Number(g.sidebar||255))+'px;padding:43px 32px;background:'+bg+'}.logo{font-weight:700;font-size:14px;display:block;margin-bottom:30px}.logo img{max-width:100%;max-height:120px}.side a{display:block;color:inherit;text-decoration:none;margin:0 0 11px;font-size:12px}.main{margin-left:'+Math.max(120,Number(g.sidebar||255))+'px;padding:45px 38px;max-width:'+Math.max(500,Number(g.contentWidth||1080)+Number(g.sidebar||255))+'px}.section{position:relative;margin-bottom:24px;cursor:pointer;min-height:45px}.section:hover{outline:1px dashed #aaa;outline-offset:2px}.section.selected{outline:2px solid #7a7a7a;outline-offset:2px}.section h2{font-size:14px;font-weight:500;margin:0 0 20px}.section p{white-space:pre-line}.section img{display:block;max-width:100%;height:auto}.gallery{display:grid}.gallery figure{margin:0;min-width:0}.gallery img{width:100%;height:auto}.gallery figcaption{font-size:11px;margin-top:7px}.cols{display:grid;grid-template-columns:1fr 1fr;gap:25px}.placeholder,.empty{background:#f4f4f3;border:1px dashed #d0d0d0;color:#999;padding:0;text-align:center}.placeholderart{max-height:310px;overflow:hidden}.placeholderart img{width:100%;max-height:310px;object-fit:cover;filter:grayscale(.15)}.empty{padding:40px}.empty{margin:40px}video{width:100%}@media(max-width:680px){.side{position:static;width:auto;padding:22px}.main{margin:0;padding:18px}.gallery{grid-template-columns:repeat(2,1fr)!important}.cols{grid-template-columns:1fr}.section{padding:20px!important}}</style></head><body><aside class="side"><div class="logo">'+(g.logoUrl?'<img src="'+esc(g.logoUrl)+'" style="max-width:'+Number(g.logoWidth||180)+'px">':esc(site.brand))+'</div>'+site.pages.map(x=>'<a href="#" data-page="'+esc(x.id)+'" style="'+(x.id===p.id?'text-decoration:underline':'')+'">'+esc(x.name)+'</a>').join('')+'</aside><main class="main">'+content+'</main></body></html>'}
let hoverResizeActive=false;

const DRAFT_KEY='mh-studio-draft-v2',editorPrefs={};let savedHash='',draftTimer,historyApplying=false,nodeClip=null,styleClip=null,previewMode=false,inlineEditing=false;
function hashSite(data){const str=JSON.stringify(data);let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(16)}
function captureHistory(){return {site:copy(site),pageId,sectionId,mode,selectedElement:selectedElement?copy(selectedElement):null}}
function checkpoint(before=captureHistory()){undo.push(before);if(undo.length>60)undo.shift();redo=[];updateHistoryButtons()}
function updateHistoryButtons(){if($('#undo'))$('#undo').disabled=!undo.length;if($('#redo'))$('#redo').disabled=!redo.length}
function markDraft(){dirty=hashSite(site)!==savedHash;updateHistoryButtons();status(dirty?'Unpublished changes':'All changes published');clearTimeout(draftTimer);draftTimer=setTimeout(()=>saveDraft(false),350)}
function saveDraft(notify=true){if(!site)return;clearTimeout(draftTimer);try{if(!dirty){localStorage.removeItem(DRAFT_KEY);if(notify)status('No unpublished changes');return}localStorage.setItem(DRAFT_KEY,JSON.stringify({version:2,base:savedHash,time:Date.now(),...captureHistory()}));if(notify)status('Draft saved locally · Not published')}catch(e){status('Local draft could not be saved. Download a JSON backup.')} }
function restoreSnapshot(snap){site=copy(snap.site);pageId=snap.pageId;sectionId=snap.sectionId;mode=snap.mode;selectedElement=snap.selectedElement?copy(snap.selectedElement):null;if(!site.pages.some(p=>p.id===pageId)){pageId=site.pages[0].id;sectionId=null;selectedElement=null;mode='page'}if(sectionId&&!findSection(sectionId)){sectionId=null;selectedElement=null;mode='page'}render();markDraft()}
function travelHistory(from,to){if(!from.length){status('No more changes to '+(from===undo?'undo':'redo'));return}to.push(captureHistory());restoreSnapshot(from.pop());updateHistoryButtons()}
function downloadFile(text,name,mime){const url=URL.createObjectURL(new Blob([text],{type:mime})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function exportDialog(){
 openModal('Download website','Choose a standalone website or an editable backup. Neither option publishes your changes.','<div class="mh-export-options"><button type="button" class="primary" id="mhExportHTML">Download HTML website</button><p class="media-note">All pages, navigation, responsive grids and CSS. Hosted media is referenced by URL.</p><button type="button" class="smallbutton" id="mhExportJSON">Download editable JSON backup</button><p class="media-note">Contains the entire draft model and style settings. Import it later to continue editing.</p><label class="smallbutton mh-import-label">Import JSON backup<input type="file" accept=".json,application/json" id="mhImportJSON" hidden></label></div>');
 $('#mhExportHTML').onclick=()=>{try{const fw=$('#preview').contentWindow;if(typeof fw.publicHTML!=='function')throw Error('Website preview has not loaded; refresh and try again.');downloadFile(fw.publicHTML(copy(site)),(slug(site.brand)||'website')+'.html','text/html;charset=utf-8');status('HTML downloaded')}catch(e){status('Export failed: '+e.message);$('#modalsub').textContent=e.message}};
 $('#mhExportJSON').onclick=()=>{downloadFile(JSON.stringify({schemaVersion:2,site},null,2),(slug(site.brand)||'website')+'-backup.json','application/json');status('Backup downloaded')};
 $('#mhImportJSON').onchange=async e=>{try{const raw=JSON.parse(await e.target.files[0].text()),next=raw.site||raw;validateImportedSite(next);confirmDialog('Import backup?','Replace your local draft with this backup? You can undo this. Nothing is published.',()=>change(()=>{site={...copy(defaults),...next,global:{...defaults.global,...next.global}};pageId=site.pages[0].id;sectionId=null;selectedElement=null;mode='page'}))}catch(err){$('#modalsub').textContent='Import failed: '+err.message}}
}
function validateImportedSite(data){
 if(!data||!data.global||!Array.isArray(data.pages)||!data.pages.length)throw Error('Not a valid Studio website backup');
 const pages=new Set(),ids=new Set();
 for(const p of data.pages){if(typeof p.id!=='string'||!p.id||pages.has(p.id)||!Array.isArray(p.sections))throw Error('Invalid or duplicate page ID');pages.add(p.id);for(const {s} of flattenSections(p.sections)){if(typeof s.id!=='string'||!s.id||ids.has(s.id)||typeof s.type!=='string')throw Error('Invalid or duplicate section ID');ids.add(s.id)}}
}
function recoverDraft(){
 try{const raw=JSON.parse(localStorage.getItem(DRAFT_KEY)||'null');if(!raw?.site||raw.version!==2)return;validateImportedSite(raw.site);if(hashSite(raw.site)===savedHash){localStorage.removeItem(DRAFT_KEY);return}
  const restore=()=>{restoreSnapshot(raw);status('Recovered local draft · Not published')};
  if(raw.base===savedHash){restore();return}
  openModal('Recover local draft?','GitHub has changed since this draft was saved. Restoring will not publish it.','<p>Local draft saved '+esc(new Date(raw.time).toLocaleString())+'.</p><div class="bottomactions"><button id="mhKeepPublished" class="smallbutton">Keep published version</button><button id="mhRecoverDraft" class="primary">Restore local draft</button></div>');
  $('#mhKeepPublished').onclick=()=>{localStorage.removeItem(DRAFT_KEY);closeModal()};$('#mhRecoverDraft').onclick=()=>{closeModal();restore()}
 }catch(e){console.warn('Draft recovery',e)}
}
function currentSelectionInfo(){if(mode==='element')return elementDetails(selectedElement);const s=section();return s&&mode==='section'?{section:s,selector:'#site .section[data-id="'+CSS.escape(s.id)+'"]'}:null}
function copySelection(cut=false){
 const info=currentSelectionInfo();if(!info)return status('Select a component first');
 let model,remove;if(mode==='section'){model=copy(info.section);remove=()=>removeSection(info.section.id)}else{const ref=selectedElement,extract=extractGridItem(ref);if(!extract)return status('This item is site-wide or cannot be copied independently');model=copy(extract.model);remove=extract.remove}
 nodeClip={model,section:mode==='section',styles:copy(elementRule(info).values)};
 if(cut)change(remove);status(cut?'Component cut · paste into a page':'Component copied')
}
function pasteSelection(){if(!nodeClip)return status('Copy a component first');change(()=>{const model=copyComponentSection(nodeClip.model);insertComponent(model,sectionId);if(!nodeClip.section&&Object.keys(nodeClip.styles).length){const sel={page:pageId,section:model.id,kind:model.type==='links'?'link':model.type==='gallery'?'artwork-image':model.type==='image'?'image':model.type==='video'?'video':model.title?'heading':'body',index:0,item:model.images?.[0]?.id};const info=elementDetails(sel);if(info)for(const [k,v] of Object.entries(nodeClip.styles))writeElementStyle(info,k,v)}});status('Component pasted')}
function duplicateSelected(){if(mode==='section'&&section())return duplicateSection(sectionId);const info=currentSelectionInfo();if(!info?.ref)return status('Select a component first');const e=extractGridItem(info.ref);if(!e)return status('This item cannot be duplicated independently');change(()=>{const model=copyComponentSection(e.model);insertComponent(model,info.ref.section);const next=elementDetails({...info.ref,section:model.id,index:0,item:model.images?.[0]?.id});if(next)for(const [k,v] of Object.entries(elementRule(info).values))writeElementStyle(next,k,v)})}
function deleteSelected(){const info=currentSelectionInfo();if(mode==='section'&&section())return confirmDialog('Delete section?','Remove this section and its nested components?',()=>change(()=>removeSection(sectionId)));if(info?.remove)return confirmDialog('Delete item?','Remove only the selected item?',()=>change(()=>{info.remove();selectedElement=null;mode=info.section?'section':'design'}));status('Select a removable component')}
function copyStyles(){const info=currentSelectionInfo();if(!info)return status('Select an item or section first');styleClip={values:copy(elementRule(info).values),section:mode==='section'?copy(info.section.style||{}):null};status('Styles copied')}
function pasteStyles(){const info=currentSelectionInfo();if(!info||!styleClip)return status('Copy styles and select their destination first');change(()=>{if(mode==='section'&&styleClip.section)info.section.style=copy(styleClip.section);for(const [k,v] of Object.entries(styleClip.values))writeElementStyle(info,k,v)});status('Styles pasted')}
const commands=[
 ['Undo','⌘ / Ctrl Z',()=>travelHistory(undo,redo)],['Redo','⌘ / Ctrl ⇧ Z',()=>travelHistory(redo,undo)],['Save local draft','⌘ / Ctrl S',()=>saveDraft()],['Push to GitHub','⌘ / Ctrl ⇧ S',()=>$('#publish').click()],['Download / import','⌘ / Ctrl ⇧ E',exportDialog],['Duplicate selected','⌘ / Ctrl D',duplicateSelected],['Copy component','⌘ / Ctrl C',()=>copySelection()],['Cut component','⌘ / Ctrl X',()=>copySelection(true)],['Paste component','⌘ / Ctrl V',pasteSelection],['Copy styles','⌘ / Ctrl ⇧ C',copyStyles],['Paste styles','⌘ / Ctrl ⇧ V',pasteStyles],['Delete selected','Delete',deleteSelected],['Add component','⌘ / Ctrl ⇧ K',()=>showTemplates(sectionId?{section:sectionId}:undefined)],['Toggle preview','⌘ / Ctrl P',()=>togglePreview()],['Command palette','⌘ / Ctrl K',()=>commandPalette()]
];
function commandPalette(){openModal('Command palette','Search editor actions and keyboard shortcuts.','<input type="search" id="mhCommandSearch" placeholder="Search commands…" style="width:100%;padding:10px;margin-bottom:12px"><div id="mhCommands">'+commands.map(([name,shortcut],i)=>'<button class="mh-command" data-command="'+i+'"><span>'+esc(name)+'</span><small>'+esc(shortcut)+'</small></button>').join('')+'</div>');$('#mhCommandSearch').oninput=e=>$('#mhCommands').querySelectorAll('button').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(e.target.value.toLowerCase()));$('#mhCommands').querySelectorAll('button').forEach(b=>b.onclick=()=>{closeModal();commands[+b.dataset.command][2]()});$('#mhCommandSearch').focus()}
function handleEditorKeys(e){
 if(!site||!document.body.classList.contains('ready')||e.defaultPrevented)return;
 if(e.target?.closest?.('.mh-rich-shell') && e.key!=='Escape')return;
 const key=e.key.toLowerCase(),mod=e.metaKey||e.ctrlKey,editable=!!(e.target?.isContentEditable||e.target?.closest?.('textarea,input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=button])'));
 let fn;
 if(key==='escape'){if(!$('#modalback').classList.contains('hidden'))fn=closeModal;else if(!editable){if(previewMode)fn=togglePreview;else if(mode==='element')fn=()=>{selectedElement=null;mode=sectionId?'section':'page';render()};else if(mode==='section')fn=()=>{const p=parentSection(sectionId);sectionId=p?.id||null;mode=p?'section':'page';render()}}}
 else if(mod&&key==='s')fn=e.shiftKey?()=>$('#publish').click():()=>saveDraft();
 else if(mod&&key==='k')fn=e.shiftKey?()=>showTemplates(sectionId?{section:sectionId}:undefined):commandPalette;
 else if(mod&&e.shiftKey&&key==='e')fn=exportDialog;
 else if(!editable&&$('#modalback').classList.contains('hidden')){
  if(mod&&key==='z')fn=()=>e.shiftKey?travelHistory(redo,undo):travelHistory(undo,redo);
  else if(mod&&key==='y')fn=()=>travelHistory(redo,undo);
  else if(mod&&key==='d')fn=duplicateSelected;
  else if(mod&&key==='c')fn=e.shiftKey?copyStyles:()=>copySelection();
  else if(mod&&key==='x')fn=()=>copySelection(true);
  else if(mod&&key==='v')fn=e.shiftKey?pasteStyles:pasteSelection;
  else if(mod&&key==='p')fn=togglePreview;
  else if(!mod&&['delete','backspace'].includes(key))fn=deleteSelected;
 }
 if(fn){e.preventDefault();e.stopPropagation();fn()}
}

function editRichText(ref){
 const info=elementDetails(ref),field=info?.fields.find(f=>!f.readonly&&['title','body'].includes(f.key));
 if(!field||!['heading','body'].includes(ref.kind))return;
 const inlineOnly=ref.kind==='heading';
 openModal('Edit '+info.name.toLowerCase(),'Select text to format it. Apply the changes to update your website.','<div id="mhRichHost"></div>');
 const host=$('#mhRichHost');$('#modalback').classList.add('mh-rich-modal');
 MHRichToolbar.mount(host,{html:MHRichText.markup(field.obj,field.key,inlineOnly),text:field.obj[field.key],inlineOnly,onCancel:closeModal,onSave:(html,text)=>{
  change(()=>{
   const old=elementDetails(ref),style=copy(elementRule(old).values),rules=(site.global.designRules||[]).filter(r=>r.selector===old.selector).map(copy);
   MHRichText.save(field.obj,field.key,html,text,inlineOnly);
   const next=elementDetails(ref);
   if(old.selector!==next.selector){writeElementStyle(old,null,null);site.global.designRules=(site.global.designRules||[]).filter(r=>r.selector!==old.selector);for(const [k,v] of Object.entries(style))writeElementStyle(next,k,v);for(const r of rules)site.global.designRules.push({...r,selector:next.selector})}
  });
  closeModal();status('Text formatting applied · Draft updated');
 }});
}
function startInlineEditing(hit){
 if(['heading','body'].includes(hit.ref.kind)){editRichText(hit.ref);return}
 const info=elementDetails(hit.ref),field=info?.fields.find(f=>!f.readonly&&['text','textarea'].includes(f.type));if(!field)return;const node=hit.node,original=String(field.obj[field.key]??'');
 inlineEditing=true;node.contentEditable='plaintext-only';node.setAttribute('role','textbox');node.setAttribute('aria-label','Edit '+info.name);node.focus();let cancelled=false;
 const finish=()=>{if(!inlineEditing)return;inlineEditing=false;const value=cancelled?original:node.innerText;node.removeAttribute('contenteditable');node.removeAttribute('role');node.removeAttribute('aria-label');if(value!==original)change(()=>{field.obj[field.key]=value});else renderPreview()};
 node.addEventListener('blur',finish,{once:true});node.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();cancelled=true;node.blur()}else if(e.key==='Enter'&&hit.ref.kind!=='body'&&!e.shiftKey){e.preventDefault();node.blur()}});
}
function setupEditorPreferences(){
 const workspace=$('.workspace'),stage=$('#stage'),root=document.documentElement;
 try{Object.assign(editorPrefs,JSON.parse(localStorage.getItem('mh-editor-prefs')||'{}'))}catch{}
 const save=()=>{try{localStorage.setItem('mh-editor-prefs',JSON.stringify(editorPrefs))}catch{}};
 const width=$('#customWidth'),zoom=$('#canvasZoom'),theme=$('#editorTheme');
 const apply=()=>{root.style.setProperty('--mh-rail-width',(editorPrefs.rail||244)+'px');root.style.setProperty('--mh-inspector-width',(editorPrefs.inspector||332)+'px');document.body.classList.toggle('mh-dark',!!editorPrefs.dark);theme.textContent=editorPrefs.dark?'Light':'Dark';zoom.value=String(editorPrefs.zoom||100);stage.style.zoom=(editorPrefs.zoom||100)/100;if(editorPrefs.width){width.value=editorPrefs.width;stage.style.width=editorPrefs.width+'px';stage.style.maxWidth='none'}};
 apply();theme.onclick=()=>{editorPrefs.dark=!editorPrefs.dark;apply();save()};zoom.onchange=()=>{editorPrefs.zoom=Number(zoom.value);apply();save()};width.onchange=()=>{const n=Number(width.value);if(!n){delete editorPrefs.width;stage.style.width='';stage.style.maxWidth=''}else editorPrefs.width=Math.max(320,Math.min(2560,n));apply();save()};
 document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{delete editorPrefs.width;width.value='';stage.style.width='';stage.style.maxWidth='';save()}));
 for(const side of ['rail','inspector']){const handle=document.querySelector('[data-resize-panel="'+side+'"]');if(!handle)continue;handle.addEventListener('pointerdown',e=>{e.preventDefault();handle.setPointerCapture(e.pointerId);const start=e.clientX,initial=Number(editorPrefs[side]||(side==='rail'?244:332));const move=ev=>{editorPrefs[side]=Math.max(side==='rail'?170:270,Math.min(side==='rail'?380:520,initial+(ev.clientX-start)*(side==='rail'?1:-1)));apply()};const done=()=>{handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',done);save()};handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',done)})}
}

function togglePreview(){previewMode=!previewMode;document.body.classList.toggle('mh-preview-mode',previewMode);$('#previewToggle').textContent=previewMode?'Exit preview':'Preview';document.querySelector('#designMode')?.classList.toggle('active',!previewMode);const d=$('#preview')?.contentDocument;d?.body.classList.toggle('mh-clean-preview',previewMode);if(!previewMode)renderPreview();applyStatePreview();status(previewMode?'Preview · editing controls hidden':'Editing mode')}


let styleScope='base',styleState='normal',statePreview=false;const styleGroupOpen=new Map();
const scopeChoices=[['base','Base · all sizes'],['xs','Mobile <480'],['sm','Mobile 480–767'],['md','Tablet 768–1023'],['lg','Desktop 1024–1279'],['xl','Wide 1280–1599'],['xxl','Extra wide ≥1600']];
const stateChoices=[['normal','Default'],['hover','Hover'],['focus','Focus'],['focusVisible','Focus visible'],['active','Active'],['disabled','Disabled'],['checked','Checked']];
function scopedRule(info){if(styleScope==='base'&&styleState==='normal')return elementRule(info);return (site.global.designRules||[]).find(r=>r.selector===info.selector&&r.scope===styleScope&&r.state===styleState)||{values:{}}}
function writeScopedStyle(info,prop,value){
 if(styleScope==='base'&&styleState==='normal')return writeElementStyle(info,prop,value);
 const rules=site.global.designRules??=[],i=rules.findIndex(r=>r.selector===info.selector&&r.scope===styleScope&&r.state===styleState);
 const values={...(i>=0?rules[i].values:{})};if(prop){if(value)values[prop]=value;else delete values[prop]}else for(const k of Object.keys(values))delete values[k];
 if(i>=0)rules.splice(i,1);if(Object.keys(values).length)rules.push({selector:info.selector,scope:styleScope,state:styleState,values})
}
function styleScopeControls(){
 const select=(id,opts,value)=>'<select id="'+id+'">'+opts.map(([v,t])=>'<option value="'+v+'" '+(v===value?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>';
 return '<div class="mh-style-tools"><input type="search" id="mhStyleSearch" placeholder="Search style settings…"><div class="mh-style-pair"><label>Breakpoint'+select('mhStyleScope',scopeChoices,styleScope)+'</label><label>State'+select('mhStyleState',stateChoices,styleState)+'</label></div><label class="mh-state-toggle"><input type="checkbox" id="mhStatePreview" '+(statePreview?'checked':'')+'> Preview selected style state</label><div class="mh-style-tools-row"><button type="button" class="smallbutton" id="mhExpandStyles">Expand all</button><button type="button" class="smallbutton" id="mhCollapseStyles">Collapse all</button><button type="button" class="smallbutton" id="mhPresetStyles">Presets</button></div><div class="media-note">Blank values inherit; changes in this scope do not overwrite the base style.</div></div>'
}
function applyStatePreview(){
 const d=$('#preview')?.contentDocument;if(!d)return;let st=d.getElementById('mhScopePreview');if(!st){st=d.createElement('style');st.id='mhScopePreview';d.head.append(st)}
 const info=currentSelectionInfo();st.textContent=statePreview&&info&&!previewMode?info.selector+'{'+Object.entries(scopedRule(info).values||{}).map(([k,v])=>k+':'+v+' !important').join(';')+'}':''
}
function setupStyleScope(root){
 const panel=root.querySelector('.mh-full-inspector');if(!panel||!root.querySelector('#mhStyleScope'))return;
 root.querySelector('#mhStyleScope').onchange=e=>{styleScope=e.target.value;renderInspector();applyStatePreview()};
 root.querySelector('#mhStyleState').onchange=e=>{styleState=e.target.value;renderInspector();applyStatePreview()};
 root.querySelector('#mhStatePreview').onchange=e=>{statePreview=e.target.checked;applyStatePreview()};
 const details=[...panel.querySelectorAll(':scope > details')];const info=currentSelectionInfo();if(info){const vals=scopedRule(info).values||{};for(const input of panel.querySelectorAll('[data-mh-style],[data-mh-style-unit]')){const prop=input.dataset.mhStyle||input.dataset.mhStyleUnit;input.title=Object.hasOwn(vals,prop)?'Local override in selected scope':'Computed or inherited value';if(Object.hasOwn(vals,prop)){const label=input.closest('label');if(label&&!label.querySelector('[data-reset-prop]')){const b=document.createElement('button');b.type='button';b.className='mh-reset-prop';b.dataset.resetProp=prop;b.textContent='↺';b.title='Reset '+prop+' to inherited';b.onclick=()=>change(()=>writeScopedStyle(info,prop,''));label.append(b)}}}}
 for(const d of details){const summary=d.querySelector('summary'),label=summary?.textContent;if(info&&label!=='12-column grid'){const props=[...new Set([...d.querySelectorAll('[data-mh-style],[data-mh-style-unit],[data-mh-seg]')].map(el=>el.dataset.mhStyle||el.dataset.mhStyleUnit||el.dataset.mhSeg))];if(props.some(k=>Object.hasOwn(scopedRule(info).values||{},k))){const reset=document.createElement('button');reset.type='button';reset.className='mh-reset-group';reset.textContent='↺';reset.title='Reset this group in the current scope';reset.onclick=e=>{e.preventDefault();e.stopPropagation();change(()=>props.forEach(k=>writeScopedStyle(info,k,'')))};summary.append(reset)}}if(styleGroupOpen.has(label))d.open=styleGroupOpen.get(label);d.addEventListener('toggle',()=>styleGroupOpen.set(label,d.open))}
 root.querySelector('#mhExpandStyles').onclick=()=>details.forEach(d=>d.open=true);
 root.querySelector('#mhCollapseStyles').onclick=()=>details.forEach(d=>d.open=false);root.querySelector('#mhPresetStyles').onclick=()=>stylePresetDialog();
 root.querySelector('#mhStyleSearch').oninput=e=>{const q=e.target.value.toLowerCase().trim();details.forEach(d=>{d.hidden=!!q&&!d.textContent.toLowerCase().includes(q);if(q&&!d.hidden)d.open=true})}
}

function stylePresetDialog(){
 const info=currentSelectionInfo();if(!info)return status('Select a component first');const presets=site.global.stylePresets||[];
 openModal('Style presets','Save or apply a detached copy of the selected scope’s overrides. Changes to a saved preset will not change components already using it.','<div class="field"><label>Preset name</label><input id="mhPresetName" placeholder="Editorial heading"></div><button class="primary" id="mhSavePreset">Save current overrides</button><div id="mhPresetList">'+presets.map((p,i)=>'<div class="mh-token-row"><span>'+esc(p.name)+'</span><button class="smallbutton" data-apply-preset="'+i+'">Apply</button><button class="smallbutton" data-delete-preset="'+i+'">×</button></div>').join('')+'</div>');
 $('#mhSavePreset').onclick=()=>{const name=$('#mhPresetName').value.trim(),values=copy(scopedRule(info).values||{});if(!name||!Object.keys(values).length){$('#modalsub').textContent='Enter a name and set at least one local style override first.';return}change(()=>{(site.global.stylePresets??=[]).push({id:uid(),name,values})});closeModal();status('Detached style preset saved')};
 $('#mhPresetList').querySelectorAll('[data-apply-preset]').forEach(b=>b.onclick=()=>{const p=presets[+b.dataset.applyPreset];change(()=>{for(const [k,v] of Object.entries(p.values||{}))writeScopedStyle(info,k,v)});closeModal();status('Preset applied as local overrides')});
 $('#mhPresetList').querySelectorAll('[data-delete-preset]').forEach(b=>b.onclick=()=>{change(()=>{site.global.stylePresets.splice(+b.dataset.deletePreset,1)});stylePresetDialog()})
}

function tokenDialog(){
 const tokens=site.global.designTokens||{},seed={primary:'#111111',surface:'#ffffff',accent:'#086ced','space-4':'16px','radius-md':'8px'};
 const entries=Object.keys(tokens).length?tokens:seed;
 openModal('Design tokens','Create reusable CSS variables. Use var(--mh-token-name) in any compatible style field.','<div id="mhTokens">'+Object.entries(entries).map(([key,val])=>'<div class="mh-token-row"><input aria-label="Token name" data-token-name value="'+esc(key)+'"><input aria-label="Token value" data-token-value value="'+esc(val)+'"><button type="button" class="smallbutton" data-token-remove>×</button></div>').join('')+'</div><button type="button" class="smallbutton" id="mhAddToken">+ Add token</button><button type="button" class="primary" id="mhSaveTokens">Save tokens</button>');
 const bind=()=>$('#mhTokens').querySelectorAll('[data-token-remove]').forEach(b=>b.onclick=()=>b.parentElement.remove());bind();
 $('#mhAddToken').onclick=()=>{$('#mhTokens').insertAdjacentHTML('beforeend','<div class="mh-token-row"><input aria-label="Token name" data-token-name placeholder="token-name"><input aria-label="Token value" data-token-value placeholder="16px"><button type="button" class="smallbutton" data-token-remove>×</button></div>');bind()};
 $('#mhSaveTokens').onclick=()=>{const next={};for(const row of $('#mhTokens').children){const key=row.querySelector('[data-token-name]').value.trim(),value=row.querySelector('[data-token-value]').value.trim();if(!/^[a-z][a-z0-9-]{0,39}$/.test(key)||!value||/[{};<>]/.test(value)||/javascript:|expression\s*\(/i.test(value)||Object.hasOwn(next,key)){ $('#modalsub').textContent='Use unique lowercase token names, e.g. accent, and valid CSS values.';return}next[key]=value}change(()=>site.global.designTokens=next);closeModal();status('Design tokens updated')}
}


function flattenSections(list=[],depth=0){return list.flatMap((s,i)=>[{s,depth,list,i},...flattenSections(s.children||[],depth+1)])}
function sectionLocation(id,p=page()){return flattenSections(p?.sections||[]).find(x=>x.s.id===id)}
function findSection(id,p=page()){return sectionLocation(id,p)?.s}
function parentSection(id,p=page()){return flattenSections(p?.sections||[]).find(x=>x.s.children?.some(c=>c.id===id))?.s}
function removeSection(id){const loc=sectionLocation(id);if(loc)loc.list.splice(loc.i,1);if(sectionId===id||!findSection(sectionId)){sectionId=null;selectedElement=null;mode='page'}}
function moveSection(id,delta){const loc=sectionLocation(id);if(!loc)return;const j=loc.i+delta;if(j<0||j>=loc.list.length)return;change(()=>{[loc.list[loc.i],loc.list[j]]=[loc.list[j],loc.list[loc.i]];sectionId=id;mode='section'})}
function duplicateSection(id){const loc=sectionLocation(id);if(!loc)return;change(()=>{const c=copyComponentSection(loc.s);loc.list.splice(loc.i+1,0,c);sectionId=c.id;selectedElement=null;mode='section'})}
function gridRef(ref,create=false){
 const p=site.pages.find(x=>x.id===ref.page)||page(),s=findSection(ref.section,p);
 if(ref.kind==='page')return {owner:p,key:'gridEnabled',value:p.gridEnabled,container:p};
 if(ref.kind==='section'&&s){
  const outer=parentSection(s.id,p)||p;
  if(create){setContainerMode(outer,'grid');s.grid??={}}
  return {slot:s.grid||{},container:s,outer};
 }
 if(ref.kind==='nav'){
  const pg=site.pages.find(x=>x.id===ref.item);if(!pg)return null;if(create)pg.grid??={};return {slot:pg.grid||{}}
 }
 if(!s)return null;
 if(ref.kind==='link'){
  const item=s.links?.[ref.index];if(!item)return null;
  if(create){setContainerMode(s,'grid');item.grid??={}}return {slot:item.grid||{},container:s}
 }
 if(ref.kind.startsWith('artwork-')){
  const item=s.images?.find(x=>x.id===ref.item);if(!item)return null;
  if(ref.kind==='artwork-link'){if(create){s.galleryGrid=true;item.grid??={}}return {slot:item.grid||{span:({'12':12,'6-6':6,'3-3-3-3':3})[s.layout]||4},container:s}}
  const key=ref.kind==='artwork-image'?'image':'caption';if(create){s.galleryGrid=true;item.partGrid??={};item.partGrid[key]??={}}
  return {slot:item.partGrid?.[key]||{},container:s}
 }
 if(!['heading','body','image','video','poster','html','divider'].includes(ref.kind))return null;
 if(create){setContainerMode(s,'grid');s.gridItems??={};s.gridItems[ref.kind]??={}}
 const fallback=s.type==='columns'&&['body','image'].includes(ref.kind)?(({'8-4':[8,4],'4-8':[4,8]})[s.layout]||[6,6])[ref.kind==='body'?0:1]:12;return {slot:s.gridItems?.[ref.kind]||{span:fallback},container:s}
}
function setGridSlot(ref,key,value){
 const target=gridRef(ref,true);if(!target?.slot)return;
 const n=Math.round(Number(value));if(!Number.isFinite(n))return;
 target.slot[key]=Math.max(key==='start'?0:1,Math.min(12,n));
 if(key==='span'&&target.slot.start)target.slot.start=Math.min(target.slot.start,13-target.slot.span);
 if(key==='start'&&target.slot.start)target.slot.span=Math.min(target.slot.span||12,13-target.slot.start)
}

function gridInspectorHTML(ref){
 const target=gridRef(ref),s=target?.slot,c=target?.container,isContainer=ref.kind==='section'||ref.kind==='page';
 if(!target)return '';
 const node=ref.kind==='section'?target.outer:c,gridActive=ref.kind==='nav'?site.pages.some(p=>p.grid):ref.kind.startsWith('artwork-')?!!c?.galleryGrid:containerMode(node)==='grid';
 const sel=(k,label,value,min=1)=>'<label>'+label+'<select data-mh-grid="'+k+'">'+Array.from({length:13-min},(_,i)=>i+min).map(n=>'<option value="'+n+'" '+(n===value?'selected':'')+'>'+(n===0?'Auto':n)+'</option>').join('')+'</select></label>';
 const mode=containerMode(c),modes=[['flow','Normal flow'],['stack','Vertical stack'],['row','Horizontal row · flex'],['grid','12-column grid']];
 const placement=isContainer?'<label>Container layout<select data-mh-grid="layout">'+modes.map(([v,t])=>'<option value="'+v+'" '+(mode===v?'selected':'')+'>'+t+'</option>').join('')+'</select></label><label>Gap · px<input type="number" min="0" max="120" data-mh-grid="gap" value="'+Number(c?.layoutGap??c?.gridGap??16)+'"></label>':'';
 const cols=s&&gridActive?'<div class="mh-column-preview">'+Array.from({length:12},(_,i)=>'<i class="'+(i>=(s.start||1)-1&&i<(s.start||1)-1+(s.span||12)?'filled':'')+'"></i>').join('')+'</div><div class="mh-style-pair">'+sel('span','Desktop span',s.span||12)+sel('start','Start column',s.start||0,0)+sel('tablet','Tablet span',s.tablet||s.span||12)+sel('mobile','Mobile span',s.mobile||12)+'</div>':s?'<button type="button" class="smallbutton" data-mh-grid-action="enable-parent">Enable grid placement in parent</button>':'';
 const actions=ref.kind==='section'?'<div class="mh-layout-actions"><button class="smallbutton" type="button" data-mh-grid-action="inside">+ Add inside</button><button class="smallbutton" type="button" data-mh-grid-action="wrap">Wrap in group</button>'+(c?.type==='group'&&c.children?.length&&!c.title&&!c.body?'<button class="smallbutton" type="button" data-mh-grid-action="unwrap">Ungroup</button>':'')+'</div><label>Move into another container<select data-mh-move-target><option value="">Choose destination…</option>'+flattenSections(page().sections).filter(x=>x.s.id!==ref.section&&!flattenSections(c?.children||[]).some(y=>y.s.id===x.s.id)).map(({s,depth})=>'<option value="'+esc(s.id)+'">'+esc('— '.repeat(depth)+(s.label||s.title||s.type))+'</option>').join('')+'</select></label><button type="button" class="smallbutton" data-mh-grid-action="move">Move inside</button>':'';
 return '<details class="mh-style-group" open><summary>Layout & placement</summary><div class="mh-style-body">'+placement+cols+actions+'<p class="media-note">Drag to insert before, after, or inside. Columns only appear in Grid mode.</p></div></details>'
}
function wrapSection(id){
 const loc=sectionLocation(id);if(!loc)return;change(()=>{const parent={...defaultSection('group'),title:'',body:'',label:'Group',layoutMode:'stack',gridEnabled:false,layoutGap:12,style:{...defaultSection('group').style,marginBottom:0},grid:loc.s.grid?copy(loc.s.grid):undefined,placement:loc.s.placement,children:[loc.s]};delete loc.s.placement;loc.list.splice(loc.i,1,parent);sectionId=parent.id;selectedElement=null;mode='section'})
}
function unwrapSection(id){
 const loc=sectionLocation(id);if(!loc||loc.s.type!=='group'||loc.s.title||loc.s.body)return;
 confirmDialog('Ungroup components?','Children keep their content and individual styles; styling on the group container is removed.',()=>change(()=>{const children=loc.s.children||[];for(const c of children)c.placement=loc.s.placement||'after';loc.list.splice(loc.i,1,...children);sectionId=children[0]?.id||null;selectedElement=null;mode=sectionId?'section':'page'}))
}
function bindGridInspector(root,ref){
 root.querySelectorAll('[data-mh-grid]').forEach(input=>input.addEventListener('change',()=>{
  const key=input.dataset.mhGrid;
  change(()=>{const target=gridRef(ref);if(key==='layout')setContainerMode(target?.container,input.value);else if(key==='gap'){if(target?.container)target.container.layoutGap=Math.max(0,Math.min(120,Number(input.value)||0))}else setGridSlot(ref,key,input.value)},false);
  renderSidebar();renderPreview();renderInspector()
 }));
 root.querySelector('[data-mh-grid-action="inside"]')?.addEventListener('click',()=>showTemplates({section:ref.section,inside:true}));
 root.querySelector('[data-mh-grid-action="enable-parent"]')?.addEventListener('click',()=>change(()=>setGridSlot(ref,'span',gridRef(ref)?.slot?.span||12)));
 root.querySelector('[data-mh-grid-action="wrap"]')?.addEventListener('click',()=>wrapSection(ref.section));
 root.querySelector('[data-mh-grid-action="unwrap"]')?.addEventListener('click',()=>unwrapSection(ref.section));
 root.querySelector('[data-mh-grid-action="move"]')?.addEventListener('click',()=>{const id=root.querySelector('[data-mh-move-target]')?.value;if(!id)return status('Choose a destination first');const plan=dropPlan(id,'inside-after',ref);if(!plan)return status('Invalid destination');change(()=>moveToDrop(ref,null,plan,1))})
}

function extractGridItem(ref){
 const info=elementDetails(ref),s=info?.section;if(!info||!s)return null;
 let type='text',props={title:'',body:'',image:'',video:'',images:[],links:[]},remove=info.remove,kind=ref.kind;
 if(kind==='heading'){props.title=s.title;props.headingTag=s.headingTag||'h1'}
 else if(kind==='body')props.body=s.body;
 else if(kind==='image'){type='image';props.image=s.image;props.imageAlt=s.imageAlt}
 else if(kind==='video'){type='video';props.video=s.video}
 else if(kind==='poster'){type='video';props.image=s.image||sampleArtwork();remove=()=>{s.image='';s.video=''}}
 else if(kind==='link'){type='links';props.links=[copy(s.links[ref.index])]}else if(kind==='html'){type='html';props.html=s.html;remove=()=>{s.html='';s.type='text'}}else if(kind==='divider'){type='divider';remove=()=>{s.type='text'}}
 else if(kind.startsWith('artwork-')){
  const item=s.images.find(x=>x.id===ref.item);if(!item)return null;
  if(kind==='artwork-caption'){props.body=[item.title,item.caption].filter(Boolean).join(' · ');kind='body';remove=()=>{item.title='';item.caption=''}}
  else{type='gallery';props.images=[copy(item)];props.layout='12';kind='artwork-image'}
 }else return null;
 if(!remove)return null;
 return {model:{...defaultSection(type),...props,style:copy(s.style||{})},remove,kind,info}
}

function containerMode(node){return node?.layoutMode||(node?.gridEnabled?'grid':node?.children?.length?'stack':'flow')}
function setContainerMode(node,mode){if(!node||!['flow','stack','row','grid'].includes(mode))return;node.layoutMode=mode;node.gridEnabled=mode==='grid'}
function insideMode(node){if(!node.layoutMode&&containerMode(node)==='flow')setContainerMode(node,'stack')}
function dropPlan(targetId,where,source){
 const target=targetId?findSection(targetId):null;
 if(targetId&&!target)return null;
 const ancestor=where==='inside'||where==='inside-before'||where==='inside-after'?target:targetId?parentSection(targetId):null;
 if(source?.kind==='section'){
  const src=findSection(source.section);if(!src||src.id===targetId)return null;
  if(ancestor&&(ancestor.id===src.id||flattenSections(src.children||[]).some(x=>x.s.id===ancestor.id)))return null
 }
 if(source?.page&&source.page!==page().id)return null;
 return {target,ancestor,where,grid:containerMode(ancestor||page())==='grid'};
}
function moveToDrop(ref,preset,plan,col=1){
 if(!plan)return false;
 const {target,ancestor,where,grid}=plan;
 const inside=where.startsWith('inside'),atRoot=!target;
 let source,extracted,oldRules,oldValues;
 if(ref?.kind==='section'){const loc=sectionLocation(ref.section);if(!loc)return false;source=loc.s;loc.list.splice(loc.i,1)}
 else if(ref){
  if(grid&&inside&&ref.section===target?.id){
   setGridSlot(ref,'span',Math.min(gridRef(ref)?.slot?.span||6,13-col));setGridSlot(ref,'start',col);selectedElement=ref;sectionId=ref.section;mode='element';return true
  }
  extracted=extractGridItem(ref);if(!extracted)return false;
  source=extracted.model;oldValues=copy(elementRule(extracted.info).values);
  oldRules=(site.global.designRules||[]).filter(r=>r.selector===extracted.info.selector).map(copy);
  extracted.remove();writeElementStyle(extracted.info,null,null);site.global.designRules=(site.global.designRules||[]).filter(r=>r.selector!==extracted.info.selector);
 }else if(preset)source=componentModel(preset);
 if(!source)return false;
 let list,index;
 if(inside&&target){
  if(!grid)insideMode(target);list=target.children??=[];
  source.placement=where==='inside-before'?'before':'after';
  if(source.placement==='before'){index=list.findIndex(c=>c.placement!=='before');if(index<0)index=list.length}else index=list.length
 }else if(target){
  const loc=sectionLocation(target.id);if(!loc)return false;
  list=loc.list;index=loc.i+(where==='after'?1:0);source.placement=target.placement||'after'
 }else{list=page().sections;index=list.length;delete source.placement}
 if(grid&&(inside||atRoot)){const old=source.grid||{};source.grid={...old,start:col,span:Math.min(old.span||6,13-col)}}
 list.splice(index,0,source);
 sectionId=source.id;selectedElement=null;mode='section';
 if(extracted){
  const dest=elementDetails({page:page().id,section:source.id,kind:extracted.kind,item:source.images?.[0]?.id,index:0});
  if(dest){for(const [k,v] of Object.entries(oldValues))writeElementStyle(dest,k,v);for(const rule of oldRules)(site.global.designRules??=[]).push({...rule,selector:dest.selector})}
 }
 return true
}
function installGridDrag(d){
 if(d.__mhGridDrag)return;d.__mhGridDrag=true;
 const type='application/x-matt-grid',component='application/x-matt-component';
 let active=null,drop=null,leaveTimer;
 const layer=d.createElement('div');layer.className='mhGridOverlay';layer.innerHTML=Array.from({length:12},(_,i)=>'<i data-col="'+(i+1)+'"></i>').join('');d.body.append(layer);
 const line=d.createElement('div');line.className='mhDropIndicator';line.innerHTML='<span></span>';d.body.append(line);
 const clear=()=>{clearTimeout(leaveTimer);layer.style.display='none';line.style.display='none';drop=null};
 const getTarget=e=>{
  const section=e.target.closest?.('#site .section[data-id]'),main=d.querySelector('#site');
  if(!section&&!e.target.closest?.('#site'))return null;
  const node=section||main,rect=node.getBoundingClientRect(),targetId=section?.dataset.id||null;
  const col=Math.max(1,Math.min(12,1+Math.floor((e.clientX-rect.left)/Math.max(1,rect.width)*12)));
  if(!section)return {id:null,where:'inside',rect,col};
  const model=findSection(targetId),isGrid=containerMode(model)==='grid';
  const leaf=e.target.closest?.('[data-mh-part], [data-artwork]');
  const directLeaf=leaf&&leaf.closest('.section[data-id]')===section&&!leaf.closest('.mhHoverBar,.mhElementBar');
  const offset=e.clientY-rect.top,edge=Math.min(20,rect.height*.17);
  let where='inside',visual=rect;
  if(isGrid){if(e.altKey)where=offset<rect.height/2?'before':'after'}
  else if(directLeaf){
   const lr=leaf.getBoundingClientRect();where=e.clientY<lr.top+lr.height/2?'inside-before':'inside-after';visual=lr;
   if(e.shiftKey){where=offset<rect.height/2?'before':'after';visual=rect}
  }else if(offset<edge)where='before';else if(offset>rect.height-edge)where='after';else where=offset<rect.height/2?'inside-before':'inside-after';
  return {id:targetId,where,rect:visual,containerRect:rect,col,leafRef:directLeaf?elementRef(leaf):null}
 };
 const show=(t,plan,span)=>{
  clearTimeout(leaveTimer);layer.style.display='none';line.style.display='none';
  if(plan.grid&&(t.where.startsWith('inside')||!t.id)){
   const r=t.containerRect||t.rect;layer.style.cssText='display:grid;left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+Math.max(38,r.height)+'px';layer.querySelectorAll('i').forEach((el,i)=>el.classList.toggle('active',i>=t.col-1&&i<t.col-1+span));return
  }
  const r=t.rect,inside=t.where.startsWith('inside'),before=t.where==='before'||t.where==='inside-before';
  line.classList.toggle('inside',inside);
  line.style.cssText='display:block;left:'+(r.left+(inside?4:0))+'px;top:'+(before?r.top:r.bottom)+'px;width:'+Math.max(24,r.width-(inside?8:0))+'px';
  line.firstChild.textContent=inside?(before?'Add inside · above':'Add inside · below'):(before?'Insert before':'Insert after');
 };
 d.addEventListener('dragstart',e=>{
  if(previewMode)return;
  const handle=e.target.closest?.('[data-mh-drag]');if(!handle)return;
  try{active=JSON.parse(handle.dataset.mhDrag);d.__mhDragging=true}catch{return}
  e.dataTransfer.setData(type,JSON.stringify(active));e.dataTransfer.effectAllowed='move'
 },true);
 d.addEventListener('dragend',()=>{active=null;d.__mhDragging=false;clear()},true);
 d.addEventListener('dragleave',e=>{if(!e.relatedTarget){clearTimeout(leaveTimer);leaveTimer=setTimeout(clear,120)}},true);
 d.addEventListener('dragover',e=>{
  if(previewMode||(!e.dataTransfer.types.includes(type)&&!e.dataTransfer.types.includes(component)))return;
  const t=getTarget(e),plan=t&&dropPlan(t.id,t.where,active);if(!plan){clear();e.stopImmediatePropagation();return}
  e.preventDefault();e.stopImmediatePropagation();e.dataTransfer.dropEffect=e.dataTransfer.types.includes(type)?'move':'copy';drop=t;
  show(t,plan,Math.min(13-t.col,gridRef(active||{kind:'none'})?.slot?.span||6))
 },true);
 d.addEventListener('drop',e=>{
  if(previewMode)return;const raw=e.dataTransfer.getData(type),preset=e.dataTransfer.getData(component);if(!raw&&!preset)return;
  const t=getTarget(e)||drop;clear();let ref=null;try{if(raw)ref=JSON.parse(raw)}catch{return}
  e.preventDefault();e.stopImmediatePropagation();const sameLeaf=ref&&t?.leafRef&&ref.kind===t.leafRef.kind&&ref.section===t.leafRef.section&&ref.item===t.leafRef.item&&ref.index===t.leafRef.index;const plan=t&&!sameLeaf&&dropPlan(t.id,t.where,ref);
  if(!plan){status('Choose a different destination. A component cannot contain itself.');active=null;d.__mhDragging=false;return}
  change(()=>moveToDrop(ref,preset,plan,t.col));$('#vvInspectorTabs [data-vv-tab="content"]')?.click();active=null;d.__mhDragging=false
 },true);
 d.defaultView.addEventListener('blur',()=>{if(!active)clear()})
}

function styleInspectorHTML(info,ref){
 const rule=scopedRule(info),node=$('#preview')?.contentDocument?.querySelector(info.selector),computed=node&&node.ownerDocument.defaultView.getComputedStyle(node);
 const val=(k,f='')=>rule.values[k]??computed?.getPropertyValue(k)??f;
 const options=(list,v)=>list.map(x=>{const [key,name]=Array.isArray(x)?x:[x,x.replace(/(^|-)([a-z])/g,(_,a,b)=>(a?' ':'')+b.toUpperCase())];return '<option value="'+esc(key)+'" '+(key===v?'selected':'')+'>'+esc(name)+'</option>'}).join('');
 const select=(k,label,list,f='')=>'<label>'+esc(label)+'<select data-mh-style="'+k+'">'+options([['','Default'],...list],String(val(k,f)).trim())+'</select></label>';
 const input=(k,label,f='',ph='')=>'<label>'+esc(label)+'<input data-mh-style="'+k+'" value="'+esc(val(k,f))+'" placeholder="'+esc(ph)+'"></label>';
 const unit=(k,label,f='',units=['px','%','em','rem','vw','vh','dvh','svh','lvh','ch','cqw','cqh','auto','fit-content','min-content','max-content'])=>{
  const raw=String(val(k,f)).trim(),match=raw.match(/^(-?\d*\.?\d+)([a-z%]*)$/i),u=match?(match[2]||'number'):units.includes(raw)?raw:units[0];
  const value=match?match[1]:raw&&units.includes(raw)?'':raw;
  return '<label>'+esc(label)+'<span class="mh-unit-control"><input data-mh-style-unit="'+k+'" value="'+esc(value)+'" placeholder="auto"><select data-mh-unit-for="'+k+'">'+options(units,u)+'</select></span></label>'
 };
 const color=(k,label,f)=>{const v=String(val(k,f)),rgb=v.match(/\d+(?:\.\d+)?/g),hex=/^#[0-9a-f]{6}$/i.test(v)?v:rgb?.length>=3?'#'+rgb.slice(0,3).map(n=>Math.min(255,Math.round(+n)).toString(16).padStart(2,'0')).join(''):'#000000';
  return '<label class="mh-color-row"><span>'+esc(label)+'</span><span class="mh-color-control"><input data-mh-style="'+k+'" value="'+esc(v)+'"><input type="color" data-mh-color="'+k+'" value="'+hex+'" aria-label="'+esc(label)+' color picker"></span></label>'};
 const seg=(k,label,values)=>'<div class="mh-segments"><label>'+esc(label)+'</label><div>'+values.map(([v,t,title])=>'<button type="button" data-mh-seg="'+k+'" data-value="'+esc(v)+'" title="'+esc(title||t)+'" aria-label="'+esc(title||t)+'" class="'+(String(val(k)).trim()===v?'active':'')+'">'+esc(t)+'</button>').join('')+'</div></div>';
 const pair=(...a)=>'<div class="mh-style-pair">'+a.join('')+'</div>';
 const group=(name,body,open=false)=>'<details class="mh-style-group" '+(open?'open':'')+'><summary>'+name+'</summary><div class="mh-style-body">'+body+'</div></details>';
 const sides=(property)=>pair(...['top','left','bottom','right'].map(side=>unit(property+'-'+side,side[0].toUpperCase()+side.slice(1),'0px')));
 const borders=pair(unit('border-width','Width','0px'),select('border-style','Style',['none','solid','dashed','dotted','double','groove','ridge','inset','outset']))+color('border-color','Border color','#000')+['top','right','bottom','left'].map(side=>'<div class="mh-style-sub">'+side[0].toUpperCase()+side.slice(1)+' border</div>'+pair(unit('border-'+side+'-width','Width','0px'),select('border-'+side+'-style','Style',['none','solid','dashed','dotted','double','groove','ridge','inset','outset']))+color('border-'+side+'-color','Color','#000')).join('');
 return '<div data-mh-tab="style" class="mh-full-inspector">'+styleScopeControls()+gridInspectorHTML(ref)+
 group('Display',pair(select('display','Display',['block','inline','inline-block','flex','inline-flex','grid','inline-grid','contents','table','none'],'block'),select('position','Position',['static','relative','absolute','fixed','sticky'],'static'))+pair(unit('top','Top','auto'),unit('left','Left','auto'),unit('bottom','Bottom','auto'),unit('right','Right','auto'))+
 seg('float','Float',[['none','×','None'],['left','≡','Float left'],['right','≡','Float right']])+'<label>Opacity<div class="mh-opacity"><input type="range" min="0" max="1" step="0.01" data-mh-opacity value="'+esc(val('opacity','1'))+'"><input type="number" min="0" max="1" step=".01" data-mh-style="opacity" value="'+esc(val('opacity','1'))+'"></div></label>'+color('background-color','Background','rgba(0, 0, 0, 0)')+color('color','Text color','rgb(0, 0, 0)')+pair(select('overflow','Overflow',['visible','hidden','clip','auto','scroll']),input('z-index','Stack order','auto'))+pair(select('visibility','Visibility',['visible','hidden','collapse']),select('box-sizing','Box sizing',['border-box','content-box']))+
 '<details class="mh-style-nested"><summary>Flex and grid alignment</summary>'+pair(select('flex-direction','Direction',['row','row-reverse','column','column-reverse']),select('flex-wrap','Wrap',['nowrap','wrap','wrap-reverse']),select('justify-content','Justify',['normal','start','end','center','space-between','space-around','space-evenly','flex-start','flex-end']),select('align-items','Align items',['normal','stretch','start','end','center','baseline','flex-start','flex-end']),select('align-self','Align self',['auto','stretch','start','end','center','baseline']),unit('gap','Gap','0px'),input('order','Order','0'),input('flex-grow','Flex grow','0'),input('flex-shrink','Flex shrink','1'),unit('flex-basis','Flex basis','auto'),unit('row-gap','Row gap','0px'),unit('column-gap','Column gap','0px'))+'</details>',true)+
 group('Typography',pair(unit('font-size','Font size','13px',['px','em','rem','%','vw']),select('font-weight','Font weight',[['100','Thin'],['200','Extra light'],['300','Light'],['400','Regular'],['500','Medium'],['600','Semibold'],['700','Bold'],['800','Extra bold'],['900','Black']]))+
 '<label>Font family<input data-mh-style="font-family" list="mh-font-options" value="'+esc(val('font-family',''))+'" placeholder="Helvetica Neue, Arial, sans-serif"><datalist id="mh-font-options">'+['Helvetica Neue','Arial','Inter','DM Sans','Georgia','Times New Roman','Verdana','Courier New','system-ui','serif','sans-serif','monospace'].map(f=>'<option value="'+esc(f)+'"></option>').join('')+'</datalist></label>'+seg('text-align','Text align',[['start','×','Default'],['left','≡','Left'],['center','≡','Center'],['right','≡','Right'],['justify','☰','Justify']])+pair(unit('line-height','Line height','normal',['number','px','em','rem','%','normal']),unit('letter-spacing','Letter spacing','normal',['px','em','rem','normal']))+
 seg('text-decoration-line','Text decoration',[['none','×','None'],['underline','↓','Underline'],['overline','↑','Overline'],['line-through','Ŧ','Strikethrough'],['underline overline','↕','Underline and overline']])+color('text-decoration-color','Decoration color','#000')+select('text-decoration-style','Decoration style',['solid','double','dotted','dashed','wavy'])+pair(select('font-style','Font style',['normal','italic','oblique']),select('text-transform','Case',['none','uppercase','lowercase','capitalize']),select('white-space','White space',['normal','nowrap','pre','pre-wrap','pre-line','break-spaces']),select('overflow-wrap','Word wrap',['normal','break-word','anywhere']))+input('text-shadow','Text shadow','none','0 1px 3px #000')+pair(unit('word-spacing','Word spacing','normal',['px','em','rem','normal']),unit('text-indent','Indent','0px'),unit('text-underline-offset','Underline offset','auto'),unit('text-decoration-thickness','Decoration thickness','auto'))+pair(select('text-wrap','Text wrap',['wrap','nowrap','balance','pretty']),select('text-overflow','Text overflow',['clip','ellipsis']),select('writing-mode','Writing mode',['horizontal-tb','vertical-rl','vertical-lr']),input('font-variation-settings','Variable axes','normal'))+input('font-feature-settings','OpenType features','normal'),true)+
 group('Size',pair(unit('width','Width','auto'),unit('height','Height','auto'),unit('min-width','Min width','0px'),unit('min-height','Min height','0px'),unit('max-width','Max width','none',['px','%','em','rem','vw','vh','none']),unit('max-height','Max height','none',['px','%','em','rem','vw','vh','none']))+pair(input('aspect-ratio','Aspect ratio','auto','16 / 9'),select('object-fit','Image fit',['fill','contain','cover','none','scale-down']))+input('object-position','Image position','50% 50%'))+
 group('Margin',sides('margin')+pair(unit('margin-inline-start','Inline start','0px'),unit('margin-inline-end','Inline end','0px'),unit('margin-block-start','Block start','0px'),unit('margin-block-end','Block end','0px')))+group('Padding',sides('padding')+pair(unit('padding-inline-start','Inline start','0px'),unit('padding-inline-end','Inline end','0px'),unit('padding-block-start','Block start','0px'),unit('padding-block-end','Block end','0px')))+group('Border',borders)+
 group('Border radius',unit('border-radius','All corners','0px')+pair(...['top-left','top-right','bottom-left','bottom-right'].map(k=>unit('border-'+k+'-radius',k.replace('-',' '),'0px'))))+
 group('Background image',input('background-image','Image URL or CSS gradient','none','https://…')+pair(select('background-size','Size',['auto','cover','contain']),select('background-repeat','Repeat',['repeat','no-repeat','repeat-x','repeat-y','space','round']),select('background-attachment','Attachment',['scroll','fixed','local']),select('background-origin','Origin',['padding-box','border-box','content-box']),select('background-clip','Clip',['border-box','padding-box','content-box','text']))+input('background-position','Position','50% 50%'))+
 group('Effects',input('box-shadow','Box shadow','none','0 4px 12px #0003')+input('filter','Filter','none','blur(2px)')+input('transform','Transform','none','rotate(2deg)')+input('transition','Transition','all 0s ease 0s','all .2s ease')+input('transform-origin','Transform origin','50% 50%')+input('backdrop-filter','Backdrop filter','none')+input('clip-path','Clip path','none')+select('mix-blend-mode','Blend mode',['normal','multiply','screen','overlay','darken','lighten','difference'])+select('cursor','Cursor',['auto','default','pointer','grab','crosshair','text','move','not-allowed']))+
 '<button type="button" class="smallbutton mh-reset-styles" data-mh-reset-style>Reset current scope</button><button type="button" class="smallbutton mh-reset-styles" data-mh-reset-all>Reset all selected styling</button></div>'
}
function bindStyleInspector(root,info,ref){
 const apply=(prop,raw)=>{
  let v=String(raw??'').trim();
  if(prop==='background-image'&&v&&v!=='none'&&!/^(url\(|(?:repeating-)?(?:linear|radial|conic)-gradient\()/i.test(v)){
   try{const u=new URL(v,$('#preview').contentWindow.location.href);if(!['http:','https:'].includes(u.protocol))throw Error();v='url("'+u.href.replace(/["\\]/g,encodeURIComponent)+'")'}catch{status('Enter a valid image URL or CSS gradient');return}
  }
  if(v&&(/[{};<>]/.test(v)||/javascript:|expression\s*\(/i.test(v)||!CSS.supports(prop,v))){status('Invalid '+prop+' value');return}
  change(()=>writeScopedStyle(info,prop,v),false);renderSidebar();renderPreview();applyStatePreview()
 };
 root.querySelectorAll('[data-mh-style]').forEach(input=>input.addEventListener('change',()=>apply(input.dataset.mhStyle,input.value)));
 root.querySelectorAll('[data-mh-color]').forEach(input=>input.addEventListener('change',()=>{const k=input.dataset.mhColor;root.querySelector('[data-mh-style="'+k+'"]').value=input.value;apply(k,input.value)}));
 root.querySelectorAll('[data-mh-seg]').forEach(b=>b.onclick=()=>{const k=b.dataset.mhSeg;apply(k,b.dataset.value);root.querySelectorAll('[data-mh-seg="'+k+'"]').forEach(x=>x.classList.toggle('active',x===b))});
 const slider=root.querySelector('[data-mh-opacity]');if(slider){slider.oninput=()=>{root.querySelector('[data-mh-style="opacity"]').value=slider.value};slider.onchange=()=>apply('opacity',slider.value)}
 root.querySelectorAll('[data-mh-style-unit]').forEach(input=>{
  const k=input.dataset.mhStyleUnit,unit=root.querySelector('[data-mh-unit-for="'+k+'"]');
  const commit=()=>{const raw=input.value.trim(),u=unit.value;apply(k,['auto','normal','none','fit-content','min-content','max-content'].includes(u)?u:!raw?'':/^[-+]?\d*\.?\d+$/.test(raw)?raw+(u==='number'?'':u):raw)};
  input.onchange=()=>{if(['auto','normal','none'].includes(unit.value)&&input.value.trim())unit.value='px';commit()};unit.onchange=commit
 });
 root.querySelector('[data-mh-reset-style]')?.addEventListener('click',()=>{change(()=>writeScopedStyle(info,null,null));});
 root.querySelector('[data-mh-reset-all]')?.addEventListener('click',()=>confirmDialog('Reset all styles?','Remove the selected item’s base, breakpoint and state overrides.',()=>change(()=>{writeElementStyle(info,null,null);site.global.designRules=(site.global.designRules||[]).filter(r=>r.selector!==info.selector)})));bindGridInspector(root,ref);setupStyleScope(root)
}


let selectedElement=null;

function updateHeadingTag(s,value){
 if(!/^h[1-6]$/.test(value)||value===(s.headingTag||'h1'))return;
 const ref={page:page().id,section:s.id,kind:'heading'},old=elementDetails(ref);
 const values=copy(elementRule(old).values),rules=(site.global.designRules||[]).filter(r=>r.selector===old.selector).map(copy);
 writeElementStyle(old,null,null);site.global.designRules=(site.global.designRules||[]).filter(r=>r.selector!==old.selector);s.headingTag=value;const next=elementDetails(ref);
 for(const [k,v] of Object.entries(values))writeElementStyle(next,k,v);for(const r of rules)site.global.designRules.push({...r,selector:next.selector})
}

function elementDetails(ref){
 if(!ref)return null;
 const g=site.global,p=site.pages.find(x=>x.id===ref.page),s=findSection(ref.section,p);
 const base=s?'#site .section[data-id="'+CSS.escape(s.id)+'"]':'';
 const fields=[];
 const add=(label,obj,key,type='text')=>fields.push({label,obj,key,type});
 let selector='',name='',remove=null;
 if(ref.kind==='nav'){
  const pg=site.pages.find(x=>x.id===ref.item);if(!pg)return null;
  name='Menu item · '+pg.name;selector='#nav a[href="#/'+CSS.escape(encodeURIComponent(pg.id))+'"]';add('Menu label',pg,'name');
  fields.push({label:'Page destination',value:'#/'+pg.id,readonly:true}); 
 }else if(ref.kind==='logo'||ref.kind==='brand'){
  name=ref.kind==='logo'?'Logo image':'Website name';selector=ref.kind==='logo'?'#brand img':'#brand';
  if(ref.kind==='logo'){add('Logo image URL',g,'logoUrl');add('Logo width · px',g,'logoWidth','number');remove=()=>{g.logoUrl=''}}
  else add('Website name',site,'brand');
 }else if(ref.kind==='footer'){
  name='Footer text';selector='#mattFooter';add('Footer text',g,'footerText','textarea');
 }else if(s){
  if(ref.kind==='heading'){name='Heading';selector=base+' > '+(/^h[1-6]$/.test(s.headingTag||'')?s.headingTag:'h1');add('Heading text',s,'title','textarea');add('Semantic heading',s,'headingTag','select');remove=()=>{s.title=''}}
  else if(ref.kind==='body'){name='Text';selector=base+' > '+(s.richText?.body?'div':'p')+'[data-mh-part="body"], '+base+' > .cols > div > '+(s.richText?.body?'div[data-mh-part="body"]':'p');add('Body text',s,'body','textarea');remove=()=>{s.body=''}}
  else if(ref.kind==='image'){name='Image';selector=base+' > img, '+base+' > .cols > div > img';add('Image URL',s,'image');add('Alternative text',s,'imageAlt');remove=()=>{s.image=''}}
  else if(ref.kind==='html'){name='HTML component';selector=base+' > iframe';add('HTML source',s,'html','textarea')}
  else if(ref.kind==='divider'){name='Divider';selector=base+' > hr'}
  else if(ref.kind==='video'){name='Video';selector=base+' > video';add('Video URL',s,'video');remove=()=>{s.video=''}}
  else if(ref.kind==='poster'){name='Video poster';selector=base+' > [data-mh-part="poster"] > img';add('Poster image URL',s,'image');add('Video URL',s,'video')}
  else if(ref.kind==='artwork-image'||ref.kind==='artwork-caption'||ref.kind==='artwork-link'){
   const i=s.images?.findIndex(x=>x.id===ref.item)??-1;if(i<0)return null;
   const item=s.images[i],tile=base+' > .tiles > [data-artwork="'+CSS.escape(item.id)+'"]';
   name=(ref.kind==='artwork-image'?'Artwork image':ref.kind==='artwork-caption'?'Artwork caption':'Artwork link')+' · '+(i+1);
   selector=tile+(ref.kind==='artwork-image'?' img':ref.kind==='artwork-caption'?' small':'');
   if(ref.kind==='artwork-image'){add('Image URL',item,'src');add('Alternative text',item,'alt')}
   add('Artwork title',item,'title');add('Artwork description',item,'caption','textarea');
   if(ref.kind==='artwork-link')fields.push({label:'Artwork destination',value:'#/artwork/'+item.id,readonly:true});
   if(ref.kind!=='artwork-caption')remove=()=>s.images.splice(i,1);
  }else if(ref.kind==='link'){
   const i=ref.index,item=s.links?.[i];if(!item)return null;
   name='Link / button · '+(i+1);selector=base+' > p:nth-of-type('+(i+1)+') > a';
   add('Link / button label',item,'text');add('Destination URL',item,'url');add('Appearance',item,'appearance','select');remove=()=>s.links.splice(i,1);
  }else return null;
 }else return null;
 return {ref,name,selector,fields,remove,section:s};
}
function elementRef(node){
 const owner=node.closest('#site .section[data-id]'),s=findSection(owner?.dataset.id),tag=node.tagName;
 const ref={page:page()?.id,section:s?.id};
 if(node.closest('#nav a')){const a=node.closest('#nav a'),href=a.getAttribute('href')||'';if(!href.startsWith('#/'))return null;try{return {...ref,kind:'nav',item:decodeURIComponent(href.slice(2))}}catch{return null}}
 if(node.closest('#brand'))return {...ref,kind:tag==='IMG'?'logo':'brand'};
 if(node.closest('#mattFooter'))return {...ref,kind:'footer'};
 if(!s||s.type==='radix'&&node.closest('[data-mh-radix]'))return null;
 const artwork=node.closest('[data-artwork]');
 if(artwork)return {...ref,kind:tag==='IMG'?'artwork-image':tag==='SMALL'?'artwork-caption':'artwork-link',item:artwork.dataset.artwork};
 if(s.type==='links'&&node.closest('a'))return {...ref,kind:'link',index:[...owner.querySelectorAll(':scope > p > a')].indexOf(node.closest('a'))};
 if(/^H[1-6]$/.test(tag))return {...ref,kind:'heading'};
 if((tag==='P'||node.dataset.mhPart==='body')&&s.type!=='links')return {...ref,kind:'body'};
 if(tag==='IMG')return {...ref,kind:s.type==='video'?'poster':'image'};
 if(tag==='VIDEO')return {...ref,kind:'video'};
 if(tag==='IFRAME')return {...ref,kind:'html'};
 if(tag==='HR')return {...ref,kind:'divider'};
 return null;
}
const elementStyleFields=[
 ['color','Text color','color'],['background-color','Background color','color'],
 ['font-size','Font size · px','number','px',6,250],['font-weight','Font weight','select','',['300','400','500','600','700','800','900']],
 ['text-align','Text alignment','select','',['left','center','right','justify']],
 ['width','Width · %','number','%',1,100],['max-width','Maximum width · %','number','%',1,100],
 ['padding','Padding · px','number','px',0,200],['margin-top','Top margin · px','number','px',0,300],
 ['margin-bottom','Bottom margin · px','number','px',0,300],['border-radius','Corner radius · px','number','px',0,150],
 ['object-fit','Image fit','select','',['contain','cover','fill','scale-down']]
];
function elementRule(info){
 const key=encodeURIComponent(info.selector).replace(/\*/g,'%2A');
 const start='/* mh-item:'+key+' */',end='/* /mh-item:'+key+' */',css=site.global.customCSS||'';
 const a=css.indexOf(start),b=a<0?-1:css.indexOf(end,a);
 const values={};
 if(b>=0){const body=css.slice(a+start.length,b);const m=body.match(/\{([^}]*)\}/);if(m)for(const decl of m[1].split(';')){const colon=decl.indexOf(':');if(colon>0)values[decl.slice(0,colon).trim()]=decl.slice(colon+1).replace(/\s*!important\s*$/,'').trim()}}
 return {start,end,css,a,b,values};
}
function writeElementStyle(info,prop,value){
 const rule=elementRule(info),values=rule.values;
 if(prop){if(value)values[prop]=value;else delete values[prop]}else for(const k of Object.keys(values))delete values[k];
 let css=rule.b>=0?rule.css.slice(0,rule.a)+rule.css.slice(rule.b+rule.end.length):rule.css;
 if(Object.keys(values).length)css+='\n'+rule.start+'\n'+info.selector+'{'+Object.entries(values).map(([k,v])=>k+':'+v+' !important').join(';')+'}\n'+rule.end+'\n';
 if(css.length>25000){status('Custom CSS limit reached; remove unused custom rules first.');return}
 site.global.customCSS=css;
}
function renderElementInspector(){
 const info=elementDetails(selectedElement);if(!info){mode=section()?'section':'page';selectedElement=null;return false}
 const root=$('#inspector'),rule=elementRule(info);
 const node=$('#preview')?.contentDocument?.querySelector(info.selector);
 const computed=node&&node.ownerDocument.defaultView.getComputedStyle(node);
 const hex=v=>{if(/^#[0-9a-f]{6}$/i.test(v||''))return v;const rgb=String(v||'').match(/\d+(?:\.\d+)?/g);return rgb&&rgb.length>=3?'#'+rgb.slice(0,3).map(n=>Math.min(255,Math.round(+n)).toString(16).padStart(2,'0')).join(''):'#ffffff'};
 let content=info.fields.map((f,i)=>f.readonly?'<div class="field"><label>'+esc(f.label)+'</label><input readonly value="'+esc(f.value)+'"></div>':field(f.label,f.obj[f.key]??'','el:'+i,f.type,f.type==='select'?(f.key==='headingTag'?['h1','h2','h3','h4','h5','h6'].map(v=>[v,v.toUpperCase()]):[['text','Text link'],['button','Solid button'],['outline','Outline button']]).map(([v,t])=>'<option value="'+v+'" '+((f.obj[f.key]||(f.key==='headingTag'?'h1':'text'))===v?'selected':'')+'>'+t+'</option>').join(''):'')).join('');
 const style=styleInspectorHTML(info,info.ref);
 root.innerHTML='<div data-mh-tab="all"><div class="eyebrow">Edit selected element</div><h2>'+esc(info.name)+'</h2><p>'+esc(info.section?.title||info.section?.type||'Site-wide element')+'</p><button type="button" id="mhParent" class="smallbutton">'+(info.section?'← Parent section':'← Site settings')+'</button></div>'+
 '<div data-mh-tab="content"><div class="subheading">Item content</div>'+(['heading','body'].includes(info.ref.kind)?'<button type="button" class="primary mh-edit-rich" id="mhEditRich">Format text ↗</button>':'')+content+(info.remove?'<button type="button" id="mhDeleteItem" class="smallbutton danger">Delete selected item</button>':'')+'</div>'+
 style+
 '<div data-mh-tab="advanced"><div class="subheading">Element selector</div><div class="field"><input readonly value="'+esc(info.selector)+'"></div><button type="button" id="mhResetAdvanced" class="smallbutton">Remove item styling</button></div>';
 const apply=fn=>{change(fn,false);renderSidebar();renderPreview()};
 root.querySelectorAll('[data-field]').forEach(input=>{let started=false;input.addEventListener('focus',()=>started=false);input.addEventListener('input',()=>{
  const f=info.fields[+input.dataset.field.split(':')[1]];if(!f||f.readonly)return;
  const v=f.type==='number'?Number(input.value):input.value;if(v===f.obj[f.key])return;
  if(!started){checkpoint(captureHistory());started=true}if(f.key==='headingTag'){updateHeadingTag(f.obj,v);setTimeout(renderInspector,0)}else f.obj[f.key]=v;markDraft();renderSidebar();renderPreview()
 })});
 bindStyleInspector(root,info,info.ref);root.querySelector('#mhEditRich')?.addEventListener('click',()=>editRichText(info.ref));
 root.querySelector('#mhParent').onclick=()=>{mode=info.section?'section':'design';selectedElement=null;render();$('#vvInspectorTabs [data-vv-tab="content"]')?.click()};
 const reset=()=>{apply(()=>writeElementStyle(info,null,null));renderElementInspector()};
 root.querySelector('#mhResetAdvanced').onclick=reset;
 const del=root.querySelector('#mhDeleteItem');if(del)del.onclick=()=>confirmDialog('Delete selected item?','Remove '+info.name+' from the website?',()=>change(()=>{writeElementStyle(info,null,null);info.remove();selectedElement=null;mode=info.section?'section':'design'}));
 return true;
}
function openElement(ref,tab='content'){
 const info=elementDetails(ref);if(!info)return;
 selectedElement=ref;sectionId=ref.section||null;mode='element';
 renderSidebar();renderInspector();
 $('#vvInspectorTabs [data-vv-tab="'+tab+'"]')?.click();
 $('#inspector').scrollTop=0;
}

function enhancePreview(){
 const d=$('#preview')?.contentDocument;if(!d||!site)return;
 installGridDrag(d);if(!d.__mhKeyboard){d.__mhKeyboard=true;d.addEventListener('keydown',handleEditorKeys,true)}d.body.classList.toggle('mh-clean-preview',previewMode);
 if(!d.getElementById('mhHoverStyles')){
  const st=d.createElement('style');st.id='mhHoverStyles';st.textContent='.mhDropIndicator{display:none;position:fixed;height:3px;background:#086ced;z-index:2147483003;pointer-events:none;box-shadow:0 0 0 1px #fff}.mhDropIndicator.inside{background:#15966f}.mhDropIndicator span{position:absolute;left:0;top:-23px;background:#086ced;color:white;font:11px Arial;padding:4px 8px;border-radius:3px;white-space:nowrap}.mhDropIndicator.inside span{background:#15966f}.mh-clean-preview .mhDropIndicator,.mh-clean-preview .mhHoverBar,.mh-clean-preview .mhHoverLabel,.mh-clean-preview .mhResize,.mh-clean-preview .mhItemPlus,.mh-clean-preview .mhSectionPlus,.mh-clean-preview .mhElementBar,.mh-clean-preview .mhGridOverlay{display:none!important}.mh-clean-preview .mh-element-outline,.mh-clean-preview .mh-element-selected,.mh-clean-preview .section:hover,.mh-clean-preview .section.mh-selected{outline:none!important}.mhGridOverlay{position:fixed;display:none;grid-template-columns:repeat(12,minmax(0,1fr));z-index:2147482999;pointer-events:none;border:1px dashed #086ced;background:#086ced0b}.mhGridOverlay i{border-right:1px dashed #086ced88;min-height:38px}.mhGridOverlay i.active{background:#086ced55;outline:1px solid #086ced}.section.mh-layout-grid:empty{min-height:70px}.mhSectionPlus,.mhItemPlus{display:none;align-items:center;justify-content:center;width:34px;height:34px;min-width:34px;border:0;border-radius:50%;background:#086ced;color:white;font:26px/1 Arial,sans-serif;box-shadow:0 3px 9px #0003;cursor:pointer;z-index:2147483002;padding:0;opacity:1}.mhSectionPlus{position:absolute;bottom:-34px;left:50%;transform:translateX(-50%)}.section:hover>.mhSectionPlus,.section.mh-selected>.mhSectionPlus,.mhSectionPlus:focus-visible{display:flex}.mhSectionPlus:hover,.mhItemPlus:hover{background:#0056c7}.mhItemPlus{position:fixed}.mh-element-hovering .section>.mhSectionPlus{display:none!important}.section{position:relative}.section:hover,.section.mh-selected{outline:2px solid #3263e9!important;outline-offset:3px}.mhHoverBar{display:none;position:absolute;right:0;top:-37px;background:#315fe6;color:white;z-index:100;align-items:center;box-shadow:0 3px 12px #0003;border-radius:3px;white-space:nowrap}.section:hover>.mhHoverBar,.section.mh-selected>.mhHoverBar{display:flex}.mhHoverBar button{background:none;color:#fff;border:0;cursor:pointer;width:33px;height:33px;display:grid;place-items:center;font-size:18px}.mhHoverBar button:hover{background:#1d45bc}.mhHoverBar .mhMove{cursor:grab;touch-action:none}.mhHoverBar .mhDivider{width:1px;height:21px;background:#ffffff55}.mhResize{display:none;position:absolute;right:-6px;bottom:-6px;width:14px;height:14px;background:#fff;border:2px solid #3263e9;cursor:nwse-resize;z-index:101;touch-action:none}.section:hover>.mhResize,.section.mh-selected>.mhResize{display:block}.mhHoverLabel{display:none;position:absolute;bottom:-21px;left:0;background:#315fe6;color:white;padding:2px 6px;font:10px/16px Arial;z-index:10}.section:hover>.mhHoverLabel,.section.mh-selected>.mhHoverLabel{display:block}';d.head.appendChild(st)
 }
 const select=(id,tab)=>{selectedElement=null;sectionId=id;mode='section';renderSidebar();renderInspector();d.querySelectorAll('#site .section').forEach(x=>x.classList.toggle('mh-selected',x.dataset.id===id));if(tab)$('#vvInspectorTabs [data-vv-tab="'+tab+'"]')?.click()};
 const reorder=(id,delta)=>moveSection(id,delta);
 const source=(sec)=>{
  const html=sec.type==='html';
  openModal(html?'Edit HTML':'Section source','Inspect the rendered section or convert it into editable HTML.','<div class="field"><label>HTML</label><textarea id="mhSource" style="min-height:290px;font:12px/1.5 monospace" '+(html?'':'readonly')+'></textarea></div><button class="primary" id="mhApplySource">'+(html?'Apply HTML':'Convert to HTML component')+'</button>');
  const input=$('#mhSource');input.value=html?sec.html||'':(()=>{const original=d.querySelector('#site .section[data-id="'+CSS.escape(sec.id)+'"]');if(!original)return '';const clone=original.cloneNode(true);clone.querySelectorAll('.mhHoverBar,.mhHoverLabel,.mhResize,.mhSectionPlus,.edit-handle').forEach(x=>x.remove());return clone.innerHTML})();
  $('#mhApplySource').onclick=()=>{const value=input.value;change(()=>{sec.type='html';sec.html=value;sec.title='Custom HTML';sec.body=''});closeModal()}
 };
 for(const el of d.querySelectorAll('#site .section')){
  if(el.querySelector(':scope > .mhHoverBar'))continue;
  const id=el.dataset.id,sec=findSection(id);if(!sec)continue;
  const bar=d.createElement('div');bar.className='mhHoverBar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Section editing tools');
  const button=(icon,title,fn,cls)=>{const b=d.createElement('button');b.type='button';b.textContent=icon;b.title=title;b.setAttribute('aria-label',title);if(cls)b.className=cls;b.onclick=e=>{e.preventDefault();e.stopPropagation();fn()};bar.appendChild(b);return b};
  const divider=()=>{const x=d.createElement('span');x.className='mhDivider';bar.appendChild(x)};
  const move=button('✥','Drag section · before, after or inside',()=>{},'mhMove');move.draggable=true;move.dataset.mhDrag=JSON.stringify({page:page().id,section:id,kind:'section'});
  button('↑','Move up',()=>reorder(id,-1));button('↓','Move down',()=>reorder(id,1));
  button('▣','Select in Navigator',()=>{select(id,'content');$('#sections [data-section="'+CSS.escape(id)+'"]')?.scrollIntoView({block:'nearest'})});
  divider();
  button('⌘','Edit HTML / source',()=>source(sec));
  button('✦','Style & layout',()=>select(id,'style'));
  button('✎','Content & typography',()=>select(id,'content'));
  button('文','Text settings',()=>select(id,'style'));
  divider();
  button('▣','Publish changes',()=>$('#publish')?.click());
  button('▢','Duplicate',()=>duplicateSection(id));
  button('🗑','Delete section',()=>confirmDialog('Delete section?','Remove this section?',()=>change(()=>{removeSection(id)})));
  button('+','Add section below',()=>showTemplates({section:id}));
  const del=bar.querySelector('[aria-label="Delete section"]');if(del){del.style.background='#c5293b';del.style.width='43px';del.style.fontSize='19px';del.style.borderLeft='1px solid #ffffff66'}
  el.appendChild(bar);
  const plus=d.createElement('button');plus.type='button';plus.className='mhSectionPlus';plus.textContent='+';plus.title='Add component below';plus.setAttribute('aria-label','Add component below this section');plus.onclick=e=>{e.preventDefault();e.stopPropagation();showTemplates({section:id})};el.appendChild(plus);
  const label=d.createElement('div');label.className='mhHoverLabel';label.textContent=sec.type.toUpperCase()+' · '+(sec.title||'Section');el.appendChild(label);
  const img=el.querySelector('img');if(img){
   const handle=d.createElement('div');handle.className='mhResize';handle.title='Drag to resize image';el.appendChild(handle);
   handle.addEventListener('pointerdown',e=>{
    e.preventDefault();e.stopPropagation();if(hoverResizeActive)return;hoverResizeActive=true;
    const start=e.clientX,width=img.getBoundingClientRect().width,base=Number(sec.style?.imageWidth)||100;
    const resizeBefore=captureHistory();
    const onMove=ev=>{const val=Math.max(15,Math.min(100,Math.round(base+(ev.clientX-start)/Math.max(100,width)*100)));sec.style??={};sec.style.imageWidth=val;img.style.maxWidth=val+'%';status('Image width '+val+'%');const field=$('#inspector [data-field="style:imageWidth"]');if(field)field.value=val};
    const onUp=()=>{d.removeEventListener('pointermove',onMove);hoverResizeActive=false;if(hashSite(resizeBefore.site)!==hashSite(site)){checkpoint(resizeBefore);markDraft()}select(id);renderPreview()};
    d.addEventListener('pointermove',onMove);d.addEventListener('pointerup',onUp,{once:true})
   })
  }
  if(id===sectionId&&mode==='section')el.classList.add('mh-selected')
 }


 if(!d.__mhElementEditing){
  d.__mhElementEditing=true;
  const css=d.createElement('style');css.textContent='.mh-element-outline{outline:2px dashed #3263e9!important;outline-offset:2px;cursor:pointer!important}.mh-element-selected{outline:2px dashed #3263e9!important;outline-offset:2px}.mhElementBar{position:fixed;z-index:2147483001;background:#315fe6;color:white;display:none;align-items:center;box-shadow:0 2px 12px #0003;border-radius:4px;white-space:nowrap;font:12px Arial,sans-serif}.mhElementBar button{background:none;color:white;border:0;padding:7px 9px;cursor:pointer;font:16px Arial,sans-serif;min-width:32px}.mhElementBar button:hover{background:#1b42b9}.mhElementBar button.mh-delete{background:#c5293b}.mhElementBar span{padding:0 8px;max-width:135px;overflow:hidden;text-overflow:ellipsis}.mh-element-hovering .section>.mhHoverBar,.mh-element-hovering .section>.mhHoverLabel,.mh-element-hovering .section>.mhResize{display:none!important}.mh-element-hovering .section:hover{outline:none!important}.section:hover,.section.mh-selected{outline-style:dashed!important}.mhHoverBar{top:-33px!important}';d.head.appendChild(css);
  const bar=d.createElement('div');bar.className='mhElementBar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Selected item editing tools');d.body.appendChild(bar);
  const plus=d.createElement('button');plus.type='button';plus.className='mhItemPlus';plus.textContent='+';plus.title='Add component below this item';plus.setAttribute('aria-label','Add component below this item');d.body.appendChild(plus);
  let hovered=null,ref=null,timer=null;
  const candidate='[data-mh-part=body],h1,h2,h3,h4,h5,h6,p,small,img,video,button,a,iframe,hr,#brand,#mattFooter';
  const resolve=target=>{
   if(!target?.closest||target.closest('.mhHoverBar,.mhElementBar,.mhHoverLabel,.mhResize,.mhSectionPlus,.mhItemPlus,.cms,.editor-launch,.edit-handle'))return null;
   const node=target.closest('[data-mh-part=body]')||target.closest(candidate);if(!node)return null;
   if(!node.closest('#site,#nav,#brand,#mattFooter'))return null;
   const r=elementRef(node);return r&&elementDetails(r)?{node,ref:r}:null
  };
  const hide=()=>{if(d.__mhDragging)return;clearTimeout(timer);if(hovered)hovered.classList.remove('mh-element-outline');hovered=null;ref=null;bar.style.display='none';plus.style.display='none';d.body.classList.remove('mh-element-hovering')};
  const later=()=>{clearTimeout(timer);timer=setTimeout(hide,320)};
  const position=()=>{
   if(!hovered?.isConnected){hide();return}
   const r=hovered.getBoundingClientRect(),w=bar.offsetWidth,h=bar.offsetHeight;
   bar.style.left=Math.max(0,Math.min(d.documentElement.clientWidth-w,r.right-w))+'px';
   bar.style.top=Math.max(0,r.top>=h?r.top-h:r.bottom)+'px';
   plus.style.left=Math.max(0,Math.min(d.documentElement.clientWidth-34,r.left+r.width/2-17))+'px';plus.style.top=Math.max(0,r.bottom)+'px';
  };
  const show=hit=>{
   clearTimeout(timer);
   if(hovered===hit.node&&bar.style.display==='flex'){position();return}
   if(hovered)hovered.classList.remove('mh-element-outline');
   hovered=hit.node;ref=hit.ref;hovered.classList.add('mh-element-outline');d.body.classList.add('mh-element-hovering');
   const info=elementDetails(ref);bar.replaceChildren();const label=d.createElement('span');label.textContent=info.name;bar.append(label);
   const button=(icon,title,action,cls='')=>{const btn=d.createElement('button');btn.type='button';btn.textContent=icon;btn.title=title;btn.setAttribute('aria-label',title);btn.className=cls;btn.onclick=e=>{e.preventDefault();e.stopPropagation();const chosen=ref;if(chosen)action(chosen)};bar.append(btn)};
   if(ref.section){button('✥','Drag item · before, after or inside',()=>{});const grip=bar.lastElementChild;grip.draggable=true;grip.dataset.mhDrag=JSON.stringify(ref);grip.style.cursor='grab'}
   button('✎','Edit selected item',r=>openElement(r,'content'));
   button('◈','Style selected item',r=>openElement(r,'style'));
   button('⚙','Advanced item settings',r=>openElement(r,'advanced'));
   button('▣','Select parent section',r=>{selectedElement=null;sectionId=r.section||null;mode=r.section?'section':'design';renderSidebar();renderInspector();$('#vvInspectorTabs [data-vv-tab="content"]')?.click()});
   if(info.remove)button('🗑','Delete selected item',r=>{openElement(r,'content');$('#mhDeleteItem')?.click()},'mh-delete');
   bar.style.display='flex';plus.style.display='flex';position()
  };
  d.addEventListener('pointerover',e=>{
   if(e.target.closest?.('.mhElementBar,.mhItemPlus')){clearTimeout(timer);return}
   if(previewMode||inlineEditing){hide();return}const hit=resolve(e.target);if(hit)show(hit);else later()
  },true);
  d.addEventListener('pointerout',e=>{
   if(!hovered)return;
   if(e.relatedTarget&&(hovered.contains(e.relatedTarget)||bar.contains(e.relatedTarget)||plus.contains(e.relatedTarget)))return;
   later()
  },true);
  bar.addEventListener('pointerenter',()=>clearTimeout(timer));bar.addEventListener('pointerleave',later);
  plus.addEventListener('pointerenter',()=>clearTimeout(timer));plus.addEventListener('pointerleave',later);plus.onclick=e=>{e.preventDefault();e.stopPropagation();const selected=ref;if(selected){hide();showTemplates(selected)}};
  d.__mhRefreshHover=()=>{if(hovered&&!hovered.isConnected)hide()};
  d.defaultView.addEventListener('scroll',()=>{if(hovered)position()},{passive:true});
  d.defaultView.addEventListener('resize',()=>{if(hovered)position()});
  d.addEventListener('dblclick',e=>{
   if(previewMode)return;const link=e.target.closest?.('#nav a');if(!link){const hit=resolve(e.target);if(hit&&['heading','body','link','footer','brand'].includes(hit.ref.kind)){e.preventDefault();e.stopImmediatePropagation();hide();startInlineEditing(hit)}return}const r=elementRef(link);if(!r||r.kind!=='nav'||!site.pages.some(p=>p.id===r.item))return;
   e.preventDefault();e.stopImmediatePropagation();hide();selectedElement=null;pageId=r.item;sectionId=null;mode='page';render();$('#vvInspectorTabs [data-vv-tab="content"]')?.click();
  },true);
  d.addEventListener('click',e=>{
   if(previewMode||inlineEditing||e.target.closest?.('.mhElementBar,.mhHoverBar,.mhResize,.mhHoverLabel,.mhSectionPlus,.mhItemPlus'))return;
   const hit=resolve(e.target);
   if(hit){e.preventDefault();e.stopImmediatePropagation();d.querySelectorAll('.mh-element-selected,.mh-selected').forEach(x=>x.classList.remove('mh-element-selected','mh-selected'));hit.node.classList.add('mh-element-selected');show(hit);openElement(hit.ref,'content');return}
   const section=e.target.closest?.('#site .section[data-id]');
   if(section&&findSection(section.dataset.id)){
    e.preventDefault();e.stopImmediatePropagation();selectedElement=null;sectionId=section.dataset.id;mode='section';renderSidebar();renderInspector();$('#vvInspectorTabs [data-vv-tab="content"]')?.click();d.querySelectorAll('.mh-element-selected,.mh-selected').forEach(x=>x.classList.remove('mh-element-selected','mh-selected'));section.classList.add('mh-selected')
   }
  },true);
 }
 d.__mhRefreshHover?.();applyStatePreview();
 d.querySelectorAll('.mh-element-selected').forEach(x=>x.classList.remove('mh-element-selected'));
 if(mode==='element'){
  const info=elementDetails(selectedElement);if(info)d.querySelector(info.selector)?.classList.add('mh-element-selected')
 }
}
let frameReady=false;
function renderPreview(){
 const f=$('#preview');if(!f||!site||!frameReady)return;
 try{
  const target='#/'+encodeURIComponent(pageId);
  if(f.contentWindow.location.hash!==target)f.contentWindow.location.hash=target;
  f.contentWindow.postMessage({type:'MATT_STUDIO_SYNC',site,pageId},location.origin);
  setTimeout(enhancePreview,90);setTimeout(enhancePreview,400);
  const d=f.contentDocument;if(d)f.style.height=Math.max(650,d.documentElement.scrollHeight+25)+'px'
 }catch(e){console.warn('Live website preview',e)}
}

function render(){renderSidebar();renderInspector();renderPreview();updateHistoryButtons();document.querySelector('#designMode')?.classList.toggle('active',!previewMode&&!inlineEditing);document.querySelector('#contentMode')?.classList.toggle('active',inlineEditing)}
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==$('#preview')?.contentWindow)return;if(e.data?.type==='MATT_STUDIO_READY'){frameReady=true;renderPreview()}if(e.data?.type==='MATT_STUDIO_RENDERED'){enhancePreview();const doc=$('#preview')?.contentDocument;if(doc)$('#preview').style.height=Math.max(650,doc.documentElement.scrollHeight+25)+'px'}});
$('#preview').addEventListener('load',()=>{frameReady=true;renderPreview()});
try{if($('#preview').contentDocument?.readyState==='complete'&&$('#preview').contentWindow.location.href!=='about:blank')frameReady=true}catch{}
function openModal(title,sub,body){$('#modaltitle').textContent=title;$('#modalsub').textContent=sub;$('#modalbody').innerHTML=body;$('#modalback').classList.remove('hidden')}function closeModal(){window.MHCraftPanel?.unmount();$('#modalback').classList.add('hidden');$('#modalback').classList.remove('mh-rich-modal')}
function sampleArtwork(i=0){
 const pool=[...new Set(site.pages.flatMap(p=>flattenSections(p.sections).map(x=>x.s)).flatMap(s=>[s.image,...(s.images||[]).map(x=>x.src)]).filter(x=>typeof x==='string'&&x&&!x.startsWith('data:')))];
 return pool.length?pool[i%pool.length]:demoArt(i)
}

function designedComponent(key){
 const pad=(n)=>({paddingTop:n,paddingBottom:n,paddingLeft:n,paddingRight:n}),
 text=(title,body='',style={},label='')=>{const s=defaultSection('text');return {...s,title,body,headingTag:'h2',label,style:{...s.style,marginBottom:0,titleSize:32,titleWeight:500,titleLineHeight:1.12,bodySize:16,lineHeight:1.55,...style}}};
 const image=(i,title='',body='',style={})=>{const s=defaultSection('image');return {...s,title,body,headingTag:'h3',image:sampleArtwork(i),imageAlt:title||'Sample artwork',style:{...s.style,marginBottom:0,titleSize:20,titleWeight:500,bodySize:13,imageFit:'cover',imageAspect:'4/3',...style}}};
 const button=(label,destination='contact',outline=false)=>{const s=defaultSection('links');return {...s,title:'',label,links:[{text:label,url:'#/'+(site.pages.some(p=>p.id===destination)?destination:page().id),appearance:outline?'outline':'button'}],style:{...s.style,marginBottom:0,fontSize:14}}};
 const group=(label,children,style={},layoutMode='stack',gap=16)=>{const s=defaultSection('group');return {...s,title:'',body:'',label,layoutMode,gridEnabled:layoutMode==='grid',layoutGap:gap,children,style:{...s.style,marginBottom:0,...style}}};
 const kicker=(t,color='#76716b')=>text('',t,{bodySize:11,weight:600,bodyColor:color,marginBottom:0},'Eyebrow');
 const mainHeading=(h,b='',style={})=>text(h,b,{titleSize:52,titleWeight:500,titleLineHeight:1.05,titleTracking:-1.2,bodySize:16,...style},'Headline');
 const card=(i,h,b)=>group(h,[image(i,'','',{imageAspect:'4/3'}),text(h,b,{titleSize:21,bodySize:14})],{},'stack',8);
 const row=(label,children,style={},gap=24)=>group(label,children,style,'row',gap);
 const route=(name)=>site.pages.some(p=>p.id===name)?name:page().id;
 switch(key){
  case 'stack':return group('Vertical group',[],{minHeight:72},'stack',12);
  case 'row':return group('Horizontal group',[],{minHeight:72},'row',20);
  case 'museumhero':return group('Editorial portfolio hero',[kicker('ARTIST PORTFOLIO  /  SELECTED WORK'),mainHeading('A closer look at the everyday.','A collection of painting, photography and works on paper, shaped by observation and material.'),image(0,'','',{imageAspect:'16/9',imageMaxHeight:570}),row('Hero caption',[text('','Selected works · Studio collection',{bodySize:12,color:'#777'}),button('Explore the collection','gallery',true)],{},12)],{...pad(24),background:'#f5f3ee'},'stack',18);
  case 'splitfeature':return row('Asymmetric studio feature',[group('Editorial introduction',[kicker('THE STUDIO'),mainHeading('An ongoing conversation.','The practice explores space, color and the relationship between familiar objects.',{titleSize:43}),button('About the artist','about',true)],{...pad(24)},'stack',14),image(2,'','',{imageAspect:'4/5',imageMaxHeight:600})],{background:'#f7f5f1',...pad(22)},28);
  case 'darkstatement':return group('Dark editorial statement',[kicker('A NOTE FROM THE STUDIO','#c5bfb3'),mainHeading('Between light and shadow.','The work invites a second look at the things we pass every day.',{titleSize:48,titleColor:'#f5f3ed',bodyColor:'#d6d1c9',align:'center'}),button('View selected work','gallery',true)],{...pad(38),color:'#f5f3ed',background:'#242522',align:'center'},'stack',18);
  case 'artcards':return group('Featured collection cards',[kicker('SELECTED COLLECTIONS'),text('Explore the body of work','Three perspectives on form, light and memory.',{titleSize:34}),row('Artwork cards',[card(1,'Works on paper','Studies in texture and mark-making.'),card(3,'Painting','Explorations of color and form.'),card(5,'Photography','Observations of the everyday.')],{},24)],{...pad(16)},'stack',16);
  case 'exhibition':return group('Exhibition feature',[image(4,'','',{imageAspect:'21/9',imageMaxHeight:390}),row('Exhibition details',[text('Recent exhibitions','A selection of presentations and ongoing projects.',{titleSize:35}),group('Exhibition information',[kicker('EXHIBITIONS'),text('Selected work','Paintings, drawings and photographic studies.',{titleSize:22,bodySize:14}),button('View CV','cv',true)],{},'stack',10)],{},28)],{...pad(14)},'stack',18);
  case 'journal':return group('Studio journal',[kicker('FROM THE STUDIO'),text('Notes, observations and recent work','An editorial view of the process behind the collection.',{titleSize:37}),row('Journal cards',[card(6,'Looking closely','An exploration of everyday detail.'),card(7,'Material and memory','A reflection on the creative process.')],{},22)],{...pad(18),background:'#f6f5f2'},'stack',16);
  case 'quoteeditorial':return group('Editorial pull quote',[kicker('STUDIO NOTES','#89847a'),text('“The work begins with observation.”','— Sample studio statement',{titleSize:43,titleWeight:400,titleLineHeight:1.12,titleTracking:-.7,bodySize:14,align:'center'})],{...pad(48),background:'#f0ede7',align:'center'},'stack',16);
  case 'contactcta':return group('Contact call to action',[kicker('GET IN TOUCH'),mainHeading('Let’s start a conversation.','For exhibitions, availability and general inquiries, get in touch with the studio.',{titleSize:42}),button('Contact the studio','contact')],{...pad(34),background:'#f1f0ed'},'stack',14);
  case 'biography':return row('Artist biography',[image(3,'','',{imageAspect:'3/4'}),group('Biography',[kicker('ABOUT THE ARTIST'),text('The artist and the practice','Working across painting, photography and drawing, the studio explores the relationship between image, material and lived experience.',{titleSize:36}),text('','The collection reflects an ongoing interest in observation, light and the details of everyday life.',{bodySize:15}),button('Read more','about',true)],{...pad(16)},'stack',12)],{},28);
  case 'process':return group('Creative process',[kicker('IN THE STUDIO'),text('From observation to finished work','A considered approach to making.',{titleSize:34}),row('Process steps',[text('01. Observe','Find inspiration in the quiet details.',{titleSize:25,bodySize:15,...pad(16),background:'#f3f1ed'}),text('02. Explore','Experiment with form, texture and color.',{titleSize:25,bodySize:15,...pad(16),background:'#f3f1ed'}),text('03. Refine','Bring the work into focus.',{titleSize:25,bodySize:15,...pad(16),background:'#f3f1ed'})],{},14)],{},18);
  case 'inquiry':return group('Inquiry information',[text('Questions about the work?','Get practical information about availability and exhibitions.',{titleSize:32}),row('Inquiry details',[text('Artwork availability','Contact the studio for current availability and details.',{titleSize:21,bodySize:15}),text('Exhibitions','Explore the portfolio and CV for selected presentations.',{titleSize:21,bodySize:15})],{},24),button('Send an inquiry','contact',true)],{...pad(30),background:'#f7f6f3'},'stack',16);
  case 'minimalgallery':{const g=componentModel('gallery');g.title='';g.label='Selected artwork';g.images=g.images.map((w,i)=>({...w,title:['Field study','Untitled','Quiet forms'][i],caption:'Sample artwork'}));g.style.marginBottom=0;return group('Minimal gallery feature',[kicker('SELECTED WORKS'),mainHeading('An archive of observations.','Paintings and works on paper.',{titleSize:39}),g,button('View gallery','gallery',true)],{...pad(18)},'stack',16)}
  default:return null
 }
}

const radixDefaults={"button":{"label":"Radix Button","title":"Explore the collection","body":""},"badge":{"label":"Radix Badge","title":"New collection","body":""},"card":{"label":"Radix Card","title":"Featured artwork","body":"A closer look at the collection."},"callout":{"label":"Radix Callout","title":"Exhibition notice","body":"Appointments are available by request."},"textfield":{"label":"Radix Text field","title":"Your name","body":"Enter your name"},"checkbox":{"label":"Radix Checkbox","title":"Keep me updated","body":""},"switch":{"label":"Radix Switch","title":"Enable updates","body":""},"slider":{"label":"Radix Slider","title":"Adjust value","body":""},"separator":{"label":"Radix Separator","title":"","body":""}};
function componentModel(key){
 if(key.startsWith('radix-')&&Object.hasOwn(radixDefaults,key.slice(6))){
  const kind=key.slice(6),s=defaultSection('radix');return {...s,...radixDefaults[kind],radixKind:kind,radixColor:'gray',radixAppearance:'light',radixRadius:'medium',radixSize:'2',radixVariant:kind==='button'?'solid':kind==='card'||kind==='checkbox'||kind==='switch'?'surface':'soft',radixUrl:kind==='button'?'#/'+(site.pages.some(p=>p.id==='gallery')?'gallery':page().id):'',radixChecked:false,radixValue:50,layoutMode:'flow'};
 }
 const designed=designedComponent(key);if(designed){designed.style.marginBottom=36;return designed}

 if(['grid','grid2','grid3','grid4','splitgrid','cards','spacer','divider'].includes(key)){
  const count=({grid2:2,grid3:3,grid4:4,splitgrid:2,cards:3})[key]||0,base=defaultSection(key==='divider'?'divider':'grid');base.title='';base.body='';base.gridEnabled=key!=='divider'&&key!=='spacer';base.layoutMode=base.gridEnabled?'grid':'flow';base.gridGap=20;base.style.minHeight=key==='divider'?0:key==='spacer'?64:count?0:70;base.children=[];
  for(let i=0;i<count;i++){const child=componentModel(key==='cards'?'image':key==='splitgrid'&&i===1?'image':'text');child.title=key==='cards'?'Featured work '+(i+1):'Column '+(i+1);if(key==='cards')child.image=sampleArtwork(i+1);child.grid={span:key==='splitgrid'?(i===0?4:8):12/count,tablet:count===4?6:12/count,mobile:12};base.children.push(child)}
  return base
 }
 const variants={
  quote:['text',{title:'“A new way to see the familiar.”',body:'— Studio notes',style:{titleSize:42,titleWeight:400,bodySize:14,align:'center'}}],
  heading:['text',{title:'A new perspective',body:'',style:{titleSize:38,titleWeight:600}}],
  paragraph:['text',{title:'',body:'Art is a way of looking more closely at the familiar. Explore a collection shaped by material, memory and observation.',style:{bodySize:16}}],
  text:['text',{title:'About the collection',body:'A selection of recent work exploring color, form and the quiet details of everyday life.',style:{titleSize:30,titleWeight:600,bodySize:15}}],
  hero:['hero',{title:'Selected works',body:'A collection of paintings, photography and works on paper.',image:sampleArtwork(0),style:{titleSize:44,titleWeight:500,bodySize:16,marginBottom:48}}],
  image:['image',{title:'Featured artwork',body:'Untitled · Mixed media on paper',image:sampleArtwork(1),style:{titleSize:26,titleWeight:500,bodySize:14}}],
  columns:['columns',{title:'Inside the studio',body:'An exploration of the creative process, from the first observation to the finished piece. Discover the ideas behind the work.',image:sampleArtwork(2),layout:'6-6',style:{titleSize:30,titleWeight:600,bodySize:15}}],
  editorial:['columns',{title:'Art & observation',body:'A quieter look at the relationship between color, texture and the everyday. Explore the latest work from the studio.',image:sampleArtwork(3),layout:'4-8',style:{titleSize:34,titleWeight:500,bodySize:16}}],
  gallery:['gallery',{title:'Selected artwork',galleryStyle:'grid',layout:'4-4-4',style:{titleSize:30,titleWeight:500}}],
  masonry:['gallery',{title:'Recent work',galleryStyle:'masonry',layout:'4-4-4',style:{titleSize:30,titleWeight:500}}],
  filmstrip:['gallery',{title:'A closer look',galleryStyle:'filmstrip',layout:'4-4-4',style:{titleSize:28,titleWeight:500}}],
  video:['video',{title:'In motion',body:'A glimpse into the creative process.',image:sampleArtwork(4),style:{titleSize:30,titleWeight:600,bodySize:15}}],
  links:['links',{title:'Discover more',links:[{text:'View the collection',url:'#/gallery',appearance:'text'},{text:'About the artist',url:'#/about',appearance:'text'}],style:{titleSize:28,titleWeight:500}}],
  button:['links',{title:'',links:[{text:'Explore the collection',url:'#/gallery',appearance:'button'}]}],
  outline:['links',{title:'',links:[{text:'Learn more',url:'#/about',appearance:'outline'}]}],
  html:['html',{title:'Custom component',html:'<div style="font-family:Helvetica,Arial,sans-serif"><h2>Custom editorial layout</h2><p>Replace this sample content with your own HTML.</p></div>',style:{titleSize:28,titleWeight:500}}]
 };
 const [type,props]=variants[key]||variants.text,base=defaultSection(type);
 const result={...base,...props,style:{...base.style,...props.style}};
 if(type==='gallery')result.images=['Study in form','Quiet observation','Color and texture'].map((title,i)=>({id:uid(),src:sampleArtwork(i+1),title,caption:'Selected work'}));
 for(const l of result.links||[]){if(l.url.startsWith('#/')&&!site.pages.some(p=>p.id===l.url.slice(2)))l.url='#/'+page().id}
 return result
}
const componentCatalog=[
 ['Featured sections',[['museumhero','Editorial portfolio hero','Large editorial headline, image and navigation'],['splitfeature','Asymmetric studio feature','Flexible two-part media and text'],['artcards','Featured collection cards','Three individually editable artwork cards'],['darkstatement','Dark editorial statement','High-contrast call to action'],['exhibition','Exhibition feature','Wide artwork with exhibition details'],['journal','Studio journal','Editorial image and article cards'],['quoteeditorial','Editorial pull quote','Large type on a warm neutral surface'],['contactcta','Contact call to action','Clean contact section'],['biography','Artist biography','Image with nested biography content'],['process','Creative process','Three modular process steps'],['inquiry','Inquiry information','Editable Q&A and contact invitation'],['minimalgallery','Minimal gallery feature','Intro and gallery with navigation']]],
 ['Text',[['heading','Heading','Standalone title'],['paragraph','Paragraph','Editorial body copy'],['text','Text & introduction','Heading with body copy'],['quote','Pull quote','Large editorial statement']]],
 ['Layouts',[['hero','Full-width hero','Large image and title'],['columns','Two columns','Text and image'],['editorial','Editorial feature','Asymmetric image and text'],['stack','Vertical group','Natural stacked components'],['row','Horizontal group','Flexible row of components'],['grid','Empty 12-column grid','Opt-in column snapping'],['grid2','Two-column grid','Two nested editable blocks'],['grid3','Three-column grid','Three nested editable blocks'],['grid4','Four-column grid','Four nested editable blocks'],['splitgrid','4 / 8 split grid','Asymmetrical nested layout'],['cards','Artwork cards','Three individually editable cards'],['spacer','Spacer','Adjustable blank space'],['divider','Divider','Horizontal rule']]],
 ['Media',[['image','Single image','Artwork and caption'],['gallery','Image gallery','Three-column grid'],['masonry','Masonry gallery','Stacked artwork'],['filmstrip','Filmstrip','Horizontal artwork'],['video','Video feature','Poster and editable video URL']]],
 ['Links & buttons',[['links','Link collection','Editable navigation links'],['button','Solid button','Filled call to action'],['outline','Outline button','Outlined call to action']]],
 ['Radix Themes',[["radix-button","Button","Link or action"],["radix-badge","Badge","Compact status label"],["radix-card","Card","Content in a framed surface"],["radix-callout","Callout","Highlighted information"],["radix-textfield","Text field","Single-line input"],["radix-checkbox","Checkbox","Labeled selection"],["radix-switch","Switch","Toggle control"],["radix-slider","Slider","Value range control"],["radix-separator","Separator","Horizontal divider"]]],
 ['Advanced',[['html','Custom HTML','Editable source markup']]]
];
function componentPreview(model){
 const fw=$('#preview')?.contentWindow;
 let markup='';
 if(model.type!=='html')try{markup=fw.renderSection(model,true)}catch{}
 if(!markup){
  markup='<section class="section"><h1>'+esc(model.title||'')+'</h1><p>'+esc(model.body||'')+'</p>'+(model.image?'<img src="'+esc(model.image)+'" alt="">':'')+'</section>'
 }
 return '<div class="templateart mh-library-preview" aria-hidden="true"><div class="mh-template-canvas" inert>'+markup+'</div></div>'
}
function copyComponentSection(original){
 const c=copy(original),oldId=original.id;c.id=uid();if(original.children)c.children=original.children.map(copyComponentSection);
 const artworkMap=[];
 for(const im of c.images||[]){const old=im.id;im.id=uid();artworkMap.push([old,im.id])}
 const css=site.global.customCSS||'';
 const from='#site .section[data-id="'+CSS.escape(oldId)+'"]',to='#site .section[data-id="'+CSS.escape(c.id)+'"]';
 for(const match of css.matchAll(/\/\* mh-item:([^*]+) \*\/\s*([^{}]+)\{([^}]*)\}\s*\/\* \/mh-item:[^*]+ \*\//g)){
  let selector=match[2].trim();if(!selector.startsWith(from))continue;
  selector=selector.split(from).join(to);
  for(const [a,b] of artworkMap)selector=selector.replace('[data-artwork="'+CSS.escape(a)+'"]','[data-artwork="'+CSS.escape(b)+'"]');
  const key=encodeURIComponent(selector).replace(/\*/g,'%2A'),block='\n/* mh-item:'+key+' */\n'+selector+'{'+match[3]+'}\n/* /mh-item:'+key+' */\n';
  if((site.global.customCSS||'').length+block.length<=25000)site.global.customCSS=(site.global.customCSS||'')+block
 }
 for(const rule of [...(site.global.designRules||[])]){if(!rule.selector.startsWith(from))continue;let selector=rule.selector.split(from).join(to);for(const [a,b] of artworkMap)selector=selector.replace('[data-artwork="'+CSS.escape(a)+'"]','[data-artwork="'+CSS.escape(b)+'"]');site.global.designRules.push({...copy(rule),selector})}
 return c
}
function insertComponent(model,anchor,inside=false){
 const loc=sectionLocation(anchor),parent=loc?.s;const list=inside&&parent?(parent.children??=[]):loc?.list||page().sections;if(inside&&parent){insideMode(parent);model.placement='after'}else if(loc?.s)model.placement=loc.s.placement||'after';
 const i=inside?-1:list.findIndex(x=>x.id===anchor);list.splice(i>=0?i+1:list.length,0,model);selectedElement=null;sectionId=model.id;mode='section';
}
function openInsertedComponent(){
 closeModal();$('#vvInspectorTabs [data-vv-tab="content"]')?.click();
 const id=sectionId;setTimeout(()=>{if(id!==sectionId)return;$('#sections [data-section="'+CSS.escape(id||'')+'"]')?.scrollIntoView({block:'nearest'});const d=$('#preview')?.contentDocument;d?.querySelector('#site .section[data-id="'+CSS.escape(id||'')+'"]')?.scrollIntoView({block:'nearest'})},250)
}
function showTemplates(context){
 const ref=context?.kind?context:null,anchor=context?.section||null,owner=findSection(anchor),info=ref?elementDetails(ref):null;let placementInside=!!context?.inside;
 const nav=ref?.kind==='nav',itemArtwork=ref?.kind?.startsWith('artwork-'),itemLink=ref?.kind==='link';
 const models=new Map(),special=[];
 const card=(key,title,desc,model,action,group)=>{models.set(key,{model,action,title,desc,group});return '<button type="button" class="template mh-library-card" data-template="'+esc(key)+'" data-group="'+esc(group)+'">'+componentPreview(model)+'<strong>'+esc(title)+'</strong><small>'+esc(desc)+'</small></button>'};
 const selectExisting=(r)=>{selectedElement=r;sectionId=r.section;mode='element'};
 if(owner){
  special.push(card('duplicate-section','Duplicate this section','Exact content and layout, inserted below.',owner,()=>insertComponent(copyComponentSection(owner),anchor),'Selected component'));
  if(ref&&['heading','body','image','poster','video'].includes(ref.kind)){
   const type=ref.kind==='heading'||ref.kind==='body'?'text':ref.kind==='video'?'video':'image';
   const model={...defaultSection(type),title:ref.kind==='heading'?owner.title:'',body:ref.kind==='body'?owner.body:'',image:ref.kind==='image'||ref.kind==='poster'?owner.image:'',video:ref.kind==='video'?owner.video:'',style:copy(owner.style||{})};
   special.unshift(card('duplicate-item','Duplicate selected '+(ref.kind==='body'?'text':ref.kind),'Insert just this item as a new editable component.',model,()=>{
    const clone={...copy(model),id:uid()};insertComponent(clone,anchor);const target={page:page().id,section:clone.id,kind:ref.kind==='poster'?'image':ref.kind};const dest=elementDetails(target);if(dest&&info)for(const [k,v] of Object.entries(elementRule(info).values))writeElementStyle(dest,k,v)
   },'Selected component'))
  }
  if(itemArtwork){
   const i=owner.images.findIndex(x=>x.id===ref.item),original=owner.images[i];
   if(original)for(const dup of [true,false]){
    const example=dup?copy(original):{id:uid(),src:sampleArtwork(i+1),title:'New artwork',caption:'Add artwork details'};
    const model={...defaultSection('gallery'),title:'',images:[example],layout:'12'};
    special.unshift(card(dup?'duplicate-artwork':'add-artwork',dup?'Duplicate artwork':'Add artwork',dup?'Copy this image and its caption.':'Insert a sample image after this artwork.',model,()=>{
     const next={...copy(example),id:uid()};owner.images.splice(i+1,0,next);
     const dst={...ref,item:next.id};
     if(dup)for(const kind of ['artwork-image','artwork-caption','artwork-link']){const src=elementDetails({...ref,kind}),dest=elementDetails({...dst,kind});if(src&&dest)for(const [k,v] of Object.entries(elementRule(src).values))writeElementStyle(dest,k,v)}
     selectExisting(dst)
    },'Selected component'))
   }
  }
  if(itemLink){
   const i=ref.index,original=owner.links[i];
   if(original)for(const [key,label,link] of [['duplicate-link','Duplicate link',copy(original)],['add-link','Add text link',{text:'New link',url:'#/'+page().id,appearance:'text'}],['add-button','Add button',{text:'Learn more',url:'#/'+page().id,appearance:'button'}]]){
    const model={...defaultSection('links'),title:'',links:[link]};
    special.unshift(card(key,label,'Insert after the selected link.',model,()=>{
     const refs=owner.links.slice(i+1).map((x,j)=>({...ref,index:i+1+j})),styles=refs.map(r=>elementRule(elementDetails(r)).values),oldStyles=elementRule(info).values;
     for(const r of refs)writeElementStyle(elementDetails(r),null,null);
     owner.links.splice(i+1,0,copy(link));
     for(let j=0;j<styles.length;j++){const dest=elementDetails({...ref,index:i+2+j});for(const [k,v] of Object.entries(styles[j]))writeElementStyle(dest,k,v)}
     const dst={...ref,index:i+1};if(key==='duplicate-link')for(const [k,v] of Object.entries(oldStyles))writeElementStyle(elementDetails(dst),k,v);
     selectExisting(dst)
    },'Selected component'))
   }
  }
 }
 const newPageWith=(model,duplicate=false)=>{
  const original=site.pages.find(p=>p.id===ref?.item),base=duplicate?(original?.name||'Page')+' copy':'New page';
  let name=base,id=slug(name),n=2;while(site.pages.some(p=>p.id===id)){name=base+' '+n++;id=slug(name)}
  const sections=duplicate?(original?.sections||[]).map(copyComponentSection):[model];
  const i=site.pages.indexOf(original);site.pages.splice(i<0?site.pages.length:i+1,0,{id,name,sections});pageId=id;sectionId=null;selectedElement=null;mode='page'
 };
 if(nav){
  const original=site.pages.find(p=>p.id===ref.item);
  if(original)special.push(card('copy-menu-page','Duplicate menu page','Copies the page and adds a new menu item.',original.sections[0]||componentModel('text'),()=>newPageWith(null,true),'Selected component'))
 }
 const groups=componentCatalog.map(([group,entries])=>[group,entries.map(([key,title,desc])=>{
  const model=componentModel(key);return card(key,title,desc,model,()=>nav?newPageWith(copy(model)):insertComponent(copy(model),anchor,placementInside),group)
 }).join('')]);
 if(special.length)groups.unshift(['Selected component',special.join('')]);
 const subtitle=nav?'Choose a starter layout for a new navigation page.':context?.inside?'Add a nested component inside the selected container.':owner?'Insert below '+(owner.title||owner.type)+', or add a matching item.':'Choose a ready-to-edit component. Sample images and content are included.';
 const active=ref?.kind==='heading'||ref?.kind==='body'?'Text':ref?.kind==='image'||ref?.kind==='poster'||ref?.kind==='video'?'Media':ref?.kind==='link'?'Links & buttons':'All';
 openModal('Component library',subtitle,(owner&&!nav?'<div class="mh-placement-control"><span>Insert</span><button type="button" data-insert-mode="after" class="smallbutton '+(!placementInside?'active':'')+'">After section</button><button type="button" data-insert-mode="inside" class="smallbutton '+(placementInside?'active':'')+'">Inside section</button></div>':'')+'<div class="mh-library-controls"><input id="mhLibrarySearch" type="search" placeholder="Search components…" aria-label="Search components"><div class="mh-library-tabs">'+['All',...groups.map(x=>x[0])].map(g=>'<button type="button" class="smallbutton" data-mh-group="'+esc(g)+'">'+esc(g)+'</button>').join('')+'</div></div><div id="mhLibraryGroups">'+groups.map(([g,c])=>'<section class="mh-library-group" data-library-group="'+esc(g)+'"><h3>'+esc(g)+'</h3><div class="templates">'+c+'</div></section>').join('')+'</div><p id="mhLibraryEmpty" hidden>No matching components.</p>');
 $('#modalbody').querySelectorAll('[data-insert-mode]').forEach(b=>b.onclick=()=>{placementInside=b.dataset.insertMode==='inside';$('#modalbody').querySelectorAll('[data-insert-mode]').forEach(x=>x.classList.toggle('active',x===b));$('#modalsub').textContent=placementInside?'Add a component inside '+(owner.label||owner.title||owner.type)+'.':'Insert after '+(owner.label||owner.title||owner.type)+'.'});const search=$('#mhLibrarySearch');let group=special.length?'All':!ref?'Featured sections':active;
 const filter=()=>{const q=search.value.trim().toLowerCase();let count=0;$('#modalbody').querySelectorAll('[data-library-group]').forEach(el=>{let shown=0;el.querySelectorAll('[data-template]').forEach(btn=>{const ok=(group==='All'||btn.dataset.group===group)&&(!q||btn.textContent.toLowerCase().includes(q));btn.hidden=!ok;shown+=Number(ok)});el.hidden=!shown;count+=shown});$('#mhLibraryEmpty').hidden=!!count;$('#modalbody').querySelectorAll('[data-mh-group]').forEach(b=>b.classList.toggle('active',b.dataset.mhGroup===group))};
 search.oninput=filter;$('#modalbody').querySelectorAll('[data-mh-group]').forEach(b=>b.onclick=()=>{group=b.dataset.mhGroup;filter()});
 $('#modalbody').querySelectorAll('[data-template]').forEach(b=>b.onclick=()=>{const entry=models.get(b.dataset.template);if(!entry)return;change(entry.action);openInsertedComponent()});
 filter()
}
function confirmDialog(title,desc,action){openModal(title,desc,'<div class="bottomactions"><button class="smallbutton" id="cancelconfirm">Cancel</button><button class="primary" id="yesconfirm">Confirm</button></div>');$('#cancelconfirm').onclick=closeModal;$('#yesconfirm').onclick=()=>{closeModal();action()}}function newPage(){openModal('Create a page','Give your new page a name and start designing.','<div class="field"><label>PAGE NAME</label><input id="newpagename" placeholder="e.g. Exhibitions"></div><button class="primary" id="createpage">Create page</button>');$('#newpagename').focus();$('#createpage').onclick=()=>{let name=$('#newpagename').value.trim(),id=slug(name);if(!name)return;if(site.pages.some(p=>p.id===id)){status('That page already exists');return}change(()=>{site.pages.push({id,name,sections:[]});pageId=id;sectionId=null;mode='page'});closeModal()}}async function load(){const r=await api('/site');if(!r.ok)throw Error('Session expired or site unavailable');site={...copy(defaults),...await r.json()};site.global={...defaults.global,...site.global};if(!site.pages?.length)site.pages=[{id:'home',name:'HOME',sections:[]}];pageId=site.pages[0].id;sectionId=null;mode='page';undo=[];redo=[];dirty=false;savedHash=hashSite(site);document.body.classList.add('ready');render();status('Live website connected · Ready to edit');recoverDraft()}$('#login').onsubmit=async e=>{e.preventDefault();$('#loginerror').textContent='Signing in…';try{const r=await fetch(API+'/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:$('#username').value,password:$('#password').value})}),j=await r.json();if(!r.ok)throw Error(j.error||'Login failed');token=j.token;sessionStorage.setItem('mh_admin_session',token);await load();$('#loginerror').textContent=''}catch(err){$('#loginerror').textContent=err.message}};$('#addsection').onclick=$('#addsection2').onclick=showTemplates;$('#newpage').onclick=newPage;$('#media').onclick=()=>{openModal('Media uploads','Add JPG, PNG, WebP, GIF, MP4 or WebM files to your GitHub repository. Copy the URL or attach it to the selected section.','<label class="media-upload"><span>↑ Choose image or video files</span><small>Files are hosted under assets/uploads · maximum 5 MB each</small><input type="file" id="libraryfiles" accept="image/*,video/mp4,video/webm,video/quicktime" multiple hidden></label><div id="libraryresults"></div>');$('#libraryfiles').onchange=async e=>{let out=$('#libraryresults');for(const file of e.target.files){if(file.size>5*1024*1024){out.insertAdjacentHTML('beforeend','<p class="danger">'+esc(file.name)+' is larger than 5 MB.</p>');continue}out.insertAdjacentHTML('beforeend','<p class="muted">Uploading '+esc(file.name)+'…</p>');try{let data=await fileToBase64(file),r=await api('/upload',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({filename:file.name,mime:file.type,data})}),j=await r.json();if(!r.ok)throw Error(j.error||'Upload failed');let item=document.createElement('div');item.style.cssText='margin:12px 0;padding:12px;border:1px solid #eee;border-radius:8px';item.innerHTML='<strong>'+esc(file.name)+'</strong><div class="field"><label>HOSTED FILE URL</label><input readonly value="'+esc(j.url)+'"></div><button class="smallbutton">Copy image / video link</button>';item.querySelector('button').onclick=()=>navigator.clipboard.writeText(j.url).then(()=>status('Media link copied')).catch(()=>{item.querySelector('input').select();status('Select and copy the URL')});out.append(item);status('Uploaded '+file.name)}catch(err){out.insertAdjacentHTML('beforeend','<p class="danger">Upload failed: '+esc(err.message)+'</p>');status('Upload failed')}}}};$('#design').onclick=()=>{mode='design';sectionId=null;render()};$('#settings').onclick=()=>{mode='page';sectionId=null;render()};$('#closemodal').onclick=closeModal;$('#modalback').onclick=e=>{if(e.target===$('#modalback'))closeModal()};document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-mode]').forEach(x=>x.classList.remove('active'));b.classList.add('active');$('#stage').className='stage '+b.dataset.mode});$('#undo').onclick=()=>travelHistory(undo,redo);$('#redo').onclick=()=>travelHistory(redo,undo);$('#download').onclick=exportDialog;$('#saveDraft').onclick=()=>saveDraft();$('#previewToggle').onclick=togglePreview;$('#tokens').onclick=tokenDialog;
$('#publish').onclick=()=>{saveDraft(false);openModal('Push to GitHub','Commit the current website model to morganlane/matthopen through your authenticated publishing API. This updates the public website when GitHub Pages deploys.','<div class="field"><label>COMMIT MESSAGE</label><input id="publishnote" value="Update website content and design"></div><button class="primary" id="confirmpublish">Push to GitHub ↗</button><div id="mhPushResult" role="status" class="media-note"></div>');$('#confirmpublish').onclick=async()=>{const b=$('#confirmpublish'),result=$('#mhPushResult'),payload=copy(site),notes=$('#publishnote').value.trim()||'Update website';b.disabled=true;status('Pushing to GitHub…');result.textContent='Waiting for the publishing server…';try{const r=await api('/publish',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({site:payload,notes})}),j=await r.json();if(!r.ok)throw Error(j.error||'Publishing failed (HTTP '+r.status+')');const sha=typeof j.commit==='string'?j.commit:j.commit?.sha||j.commit_sha||j.sha;if(!/^[a-f0-9]{7,64}$/i.test(sha||''))throw Error('Server accepted the request but did not return a verifiable commit SHA. Check GitHub before retrying.');savedHash=hashSite(payload);markDraft();saveDraft(false);status('GitHub commit '+sha.slice(0,8));result.innerHTML='Commit created: <a href="https://github.com/morganlane/matthopen/commit/'+esc(sha)+'" target="_blank" rel="noopener">'+esc(sha.slice(0,12))+' ↗</a>. GitHub Pages may take a moment to deploy.';b.textContent='Pushed to GitHub'}catch(e){status('Push failed: '+e.message);result.textContent=e.message;b.disabled=false}}};
$('#designMode').onclick=()=>{if(previewMode)togglePreview();inlineEditing=false;document.querySelector('#designMode').classList.add('active');document.querySelector('#contentMode').classList.remove('active');status('Design mode · select an element to edit styles')};$('#contentMode').onclick=()=>{if(previewMode)togglePreview();inlineEditing=true;document.querySelector('#contentMode').classList.add('active');document.querySelector('#designMode').classList.remove('active');status('Content mode · double-click text in the canvas to edit')};$('#shortcuts').onclick=commandPalette;
$('#history').onclick=async()=>{openModal('Version history','Restore a previous published version.','<div id="versions" class="muted">Loading versions…</div>');try{let r=await api('/history'),j=await r.json();if(!r.ok)throw Error(j.error||'History unavailable');$('#versions').innerHTML=(j.versions||[]).map(v=>'<div style="padding:15px 0;border-bottom:1px solid #eee;display:flex;align-items:center;gap:10px"><div style="flex:1"><strong>'+esc(v.message)+'</strong><div class="muted">'+esc(v.date)+' · '+esc(v.sha.slice(0,8))+'</div></div><button class="smallbutton" data-restore="'+esc(v.sha)+'">Restore</button></div>').join('');$('#versions').querySelectorAll('[data-restore]').forEach(b=>b.onclick=()=>confirmDialog('Restore version?','This will publish the selected historical version.',async()=>{let r=await api('/restore',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sha:b.dataset.restore})});if(!r.ok){status('Restore failed');return}await load();status('Version restored')}))}catch(e){$('#versions').textContent=e.message}};$('#mhCraftLayers').onclick=()=>{
 if(!site||!window.MHCraftPanel)return status('Layer editor is loading; try again.');
 const original=copy(page().sections),ids=flattenSections(original).map(({s})=>s.id).sort();
 openModal('Organize layers','Drag to reorder or nest components. Apply to update the page.','<div id="mhCraftHost"></div>');
 window.MHCraftPanel.mount($('#mhCraftHost'),original,next=>{
  const result=flattenSections(next).map(({s})=>s.id).sort();
  if(JSON.stringify(ids)!==JSON.stringify(result))throw Error('Layer IDs changed; cannot apply.');
  change(()=>{page().sections=next;selectedElement=null;sectionId=null;mode='page'});
  closeModal();status('Layer order updated');
 },closeModal);
};
setupEditorPreferences();document.addEventListener('keydown',handleEditorKeys,true);window.addEventListener('pagehide',()=>{if(site&&dirty)saveDraft(false)});if(token)load().catch(()=>{sessionStorage.removeItem('mh_admin_session');token='';document.body.classList.remove('ready')})})();
