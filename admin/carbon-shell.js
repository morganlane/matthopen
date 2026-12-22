(function(){
 const buttons=[...document.querySelectorAll('[data-rail-tab]')],layers=document.getElementById('mhLayerPanel'),components=document.querySelector('.vv-library');
 function select(tab){buttons.forEach(b=>b.setAttribute('aria-selected',String(b.dataset.railTab===tab)));layers.hidden=tab!=='layers';components.hidden=tab!=='components'}
 buttons.forEach(b=>b.addEventListener('click',()=>select(b.dataset.railTab)));
 document.querySelector('#vvInspectorTabs')?.setAttribute('role','tablist');
 document.querySelectorAll('#vvInspectorTabs button').forEach(b=>b.setAttribute('role','tab'));
 select('layers');
})();
