/* Radix Themes islands for the existing model-driven Studio and public renderer.
   Load the real React library only on pages containing Radix components.
   A native HTML fallback remains available if the CDN cannot be reached. */
const version = '3.2.1';
const reactVersion = '18.3.1';
const cdn = 'https://esm.sh/';
const roots = new Map();
let runtime;
const choose = (value, values, otherwise) => values.includes(value) ? value : otherwise;
const urlFor = (value) => {
  const url = String(value || '').trim();
  return /^(https?:\/\/|#\/|mailto:|tel:|\/(?!\/))/i.test(url) && !/[\u0000-\u001f\\]/.test(url) ? url : '';
};
function loadRuntime() {
  if (runtime) return runtime;
  const css = new Promise((resolve,reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://cdn.jsdelivr.net/npm/@radix-ui/themes@' + version + '/styles.css';
    link.onload = resolve;
    link.onerror = () => reject(new Error('Radix stylesheet unavailable'));
    document.head.appendChild(link);
  });
  runtime = Promise.all([
    import(cdn + 'react@' + reactVersion + '?target=es2022'),
    import(cdn + 'react-dom@' + reactVersion + '/client?deps=react@' + reactVersion + '&target=es2022'),
    import(cdn + '@radix-ui/themes@' + version + '?bundle&deps=react@' + reactVersion + ',react-dom@' + reactVersion + '&target=es2022'),
    css
  ]);
  return runtime;
}
function createComponent(React, R, config) {
  const h = React.createElement;
  const size = choose(String(config.size), ['1','2','3'], '2');
  const variant = (values, otherwise) => choose(config.variant, values, otherwise);
  const label = String(config.title || '');
  const body = String(config.body || '');
  const color = choose(config.color, ['gray','gold','bronze','brown','yellow','amber','orange','tomato','red','ruby','crimson','pink','plum','purple','violet','iris','indigo','blue','cyan','teal','jade','green','grass','lime','mint','sky'], 'gray');
  let element;
  switch (config.kind) {
    case 'badge':
      element = h(R.Badge, {size, variant:variant(['solid','soft','surface','outline'],'soft')}, label);
      break;
    case 'card':
      element = h(R.Card, {size, variant:variant(['surface','classic','ghost'],'surface')},
        h(R.Flex, {direction:'column',gap:'2'}, h(R.Heading,{as:'h3',size:'4'},label),h(R.Text,{size:'2',style:{whiteSpace:'pre-line'}},body)));
      break;
    case 'callout':
      element = h(R.Callout.Root, {size, variant:variant(['soft','surface','outline'],'soft')},
        h(R.Callout.Text,{style:{whiteSpace:'pre-line'}},h('strong',null,label),body ? ' — '+body : ''));
      break;
    case 'textfield':
      element = h(R.Flex,{direction:'column',gap:'2'},h(R.Text,{as:'label',size:'2'},label,
        h(R.TextField.Root,{size,variant:variant(['surface','soft'],'surface'),placeholder:body,style:{marginTop:'6px'}})));
      break;
    case 'checkbox':
    case 'switch': {
      const Control = config.kind === 'switch' ? R.Switch : R.Checkbox;
      element = h(R.Text,{as:'label',size:'2'},h(R.Flex,{align:'center',gap:'2'},h(Control,{size,variant:variant(['surface','classic','soft'],'surface'),defaultChecked:!!config.checked}),label));
      break;
    }
    case 'slider':
      element = h(R.Flex,{direction:'column',gap:'2'},h(R.Text,{size:'2'},label),h(R.Slider,{size,variant:variant(['surface','classic','soft'],'surface'),min:0,max:100,step:1,defaultValue:[Math.max(0,Math.min(100,Number(config.value)||0))],'aria-label':label||'Value'}));
      break;
    case 'separator':
      element = h(R.Separator,{size:'4',orientation:'horizontal'});
      break;
    default: {
      const href = urlFor(config.url);
      const props = {size,variant:variant(['solid','soft','surface','outline','ghost'],'solid')};
      element = href ? h(R.Button,{...props,asChild:true},h('a',{href},label)) : h(R.Button,{...props,type:'button'},label);
    }
  }
  return h(R.Theme,{appearance:choose(config.appearance,['light','dark'],'light'),accentColor:color,grayColor:'gray',radius:choose(config.radius,['none','small','medium','large','full'],'medium'),hasBackground:config.appearance==='dark',style:{minHeight:0,display:'block',maxWidth:'100%',fontFamily:'inherit',padding:config.appearance==='dark'?'8px':0}},element);
}
async function mount(node) {
  if (roots.has(node)) return;
  roots.set(node,null);
  try {
    const config = JSON.parse(node.dataset.mhRadix);
    const [React, DOM, Radix] = await loadRuntime();
    if (!node.isConnected || !roots.has(node)) return;
    const fallback = document.createElement('div');
    while (node.firstChild) fallback.appendChild(node.firstChild);
    const target = document.createElement('div');
    target.hidden = true;
    node.append(fallback,target);
    const root = DOM.createRoot(target);
    roots.set(node,root);
    class Boundary extends React.Component {
      constructor(props) { super(props); this.state = {failed:false}; }
      static getDerivedStateFromError() { return {failed:true}; }
      componentDidCatch(error) { target.hidden = true; fallback.hidden = false; console.warn('Radix component fallback:',error); }
      render() { return this.state.failed ? null : this.props.children; }
    }
    function Island() {
      React.useLayoutEffect(() => { target.hidden = false; fallback.hidden = true; },[]);
      return createComponent(React,Radix,config);
    }
    root.render(React.createElement(Boundary,null,React.createElement(Island)));
  } catch (error) { console.warn('Radix Themes unavailable; using native controls.',error); }
}
function sync() {
  for (const [node,root] of roots) {
    if (!node.isConnected) { if(root)root.unmount(); roots.delete(node); }
  }
  document.querySelectorAll('#site [data-mh-radix]').forEach(mount);
}
let queued = false;
const observer = new MutationObserver(() => {
  if (queued) return;
  queued = true;
  queueMicrotask(() => { queued = false; sync(); });
});
const site = document.getElementById('site');
if (site) { observer.observe(site,{childList:true,subtree:true}); sync(); }
