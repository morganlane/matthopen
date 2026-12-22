/* Shared rich text format: retain plain text for older readers and sanitize markup at render time. */
(function(){
 'use strict';
 const inline=new Set(['B','STRONG','I','EM','U','S','STRIKE','SPAN','A','BR','SUB','SUP','CODE']);
 const block=new Set(['DIV','P','UL','OL','LI','BLOCKQUOTE','TABLE','TBODY','THEAD','TR','TD','TH','H2','H3','H4','PRE','HR']);
 const properties=['font-weight','font-style','font-size','font-family','color','background-color','text-decoration','text-decoration-line','text-align','margin-left','padding-left','list-style-type','vertical-align'];
 const unsafe=new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','MATH','FORM','INPUT','BUTTON','TEXTAREA','SELECT','LINK','META']);
 function safeLink(v){v=String(v||'').trim();return /^(https?:\/\/|mailto:|tel:|#|\/(?!\/))/i.test(v)&&!/[\u0000-\u001f\\]/.test(v)?v:''}
 function sanitize(html,{inlineOnly=false}={}){
  const template=document.createElement('template'),out=document.createElement('div');
  template.innerHTML=String(html||'').slice(0,100000);
  function clean(node,parent){
   if(node.nodeType===3){parent.append(document.createTextNode(node.textContent));return}
   if(node.nodeType!==1)return;
   if(node.tagName==='INPUT'&&node.getAttribute('type')==='checkbox'&&!inlineOnly){
    const input=document.createElement('input');input.type='checkbox';input.setAttribute('aria-label','Checklist item');if(node.checked||node.hasAttribute('checked'))input.setAttribute('checked','');parent.append(input);return;
   }
   if(unsafe.has(node.tagName))return;
   let tag=node.tagName;
   if(tag==='FONT')tag='SPAN';
   if(!inline.has(tag)&&!(block.has(tag)&&!inlineOnly)){for(const child of node.childNodes)clean(child,parent);if(inlineOnly&&block.has(tag))parent.append(document.createElement('br'));return}
   const el=document.createElement(tag.toLowerCase());
   if(tag==='A'){const href=safeLink(node.getAttribute('href'));if(href){el.setAttribute('href',href);el.setAttribute('rel','noopener noreferrer');if(/^https?:/i.test(href))el.setAttribute('target','_blank')}}
   if(tag==='TD'||tag==='TH')for(const prop of ['colspan','rowspan']){const n=Number(node.getAttribute(prop));if(n>=2&&n<=20)el.setAttribute(prop,String(n))}
   for(const prop of properties){const v=node.style.getPropertyValue(prop);if(v&&CSS.supports(prop,v)&&!/[{};<>]|url\(|expression\(/i.test(v))el.style.setProperty(prop,v)}
   if(node.tagName==='FONT'){
    const color=node.getAttribute('color'),face=node.getAttribute('face'),size=Number(node.getAttribute('size'));
    if(color&&CSS.supports('color',color))el.style.color=color;
    if(face&&CSS.supports('font-family',face))el.style.fontFamily=face;
    if(size>=1&&size<=7)el.style.fontSize=[0,10,13,16,18,24,32,48][size]+'px';
   }
   if(node.getAttribute('align')&&['left','center','right','justify'].includes(node.getAttribute('align')))el.style.textAlign=node.getAttribute('align');
   for(const child of node.childNodes)clean(child,el);
   parent.append(el);
  }
  for(const child of template.content.childNodes)clean(child,out);
  return out.innerHTML;
 }
 function markup(obj,key,inlineOnly=false){
  const record=obj?.richText?.[key];if(!record||record.text!==obj[key])return null;
  return sanitize(record.html,{inlineOnly});
 }
 function save(obj,key,html,text,inlineOnly=false){
  obj[key]=String(text||'');obj.richText??={};obj.richText[key]={text:obj[key],html:sanitize(html,{inlineOnly})};
 }
 window.MHRichText={sanitize,markup,save,safeLink};
})();
