import React from 'react';
import {createRoot} from 'react-dom/client';
import {Editor, Frame, Element, useNode, useEditor} from '@craftjs/core';
import {Button} from '@carbon/react';
function Canvas({children}){
 const {connectors:{connect}}=useNode();
 return <div className="mh-craft-canvas" ref={el=>el&&connect(el)}>{children}</div>;
}
function Layer({section,children}){
 const {connectors:{connect,drag}, selected}=useNode(n=>({selected:n.events.selected}));
 return <div className={'mh-craft-layer'+(selected?' selected':'')} ref={el=>el&&connect(el)}>
  <div className="mh-craft-row" ref={el=>el&&drag(el)}><span aria-hidden="true">⠿</span><strong>{section.label||section.title||section.type}</strong><span>{section.type}</span></div>
  <div className="mh-craft-children">{children}</div>
 </div>;
}
function toElement(s){
 const {children=[],...section}=s;
 return <Element key={s.id} is={Layer} canvas section={section}>{children.map(toElement)}</Element>;
}
function fromTree(nodes){
 const seen=new Set();
 function read(id){
  const n=nodes[id];if(!n||!n.props?.section||seen.has(id))throw Error('Invalid layer tree');
  seen.add(id);const section=structuredClone(n.props.section);
  const children=(n.nodes||[]).map(read);
  if(children.length) {section.children=children;section.layoutMode=section.layoutMode==='flow'||!section.layoutMode?'stack':section.layoutMode;}
  else if(Object.hasOwn(section,'children'))section.children=[];
  return section;
 }
 return (nodes.ROOT?.nodes||[]).map(read);
}
function Controls({onApply,onCancel}){
 const {actions,query,selected,canUndo,canRedo}=useEditor((state,q)=>({selected:[...state.events.selected][0],canUndo:q.history.canUndo(),canRedo:q.history.canRedo()}));
 const [error,setError]=React.useState('');
 const n=selected&&selected!=='ROOT'?query.node(selected).get():null;
 const move=(delta)=>{if(!n)return;const parent=n.data.parent, siblings=query.node(parent).get().data.nodes,index=siblings.indexOf(selected),next=index+delta;if(next>=0&&next<siblings.length)actions.move(selected,parent,next)};
 return <><div className="mh-craft-controls">
  <Button size="sm" kind="ghost" disabled={!canUndo} onClick={()=>actions.history.undo()}>Undo</Button>
  <Button size="sm" kind="ghost" disabled={!canRedo} onClick={()=>actions.history.redo()}>Redo</Button>
  <Button size="sm" kind="tertiary" disabled={!n} onClick={()=>move(-1)}>Move up</Button>
  <Button size="sm" kind="tertiary" disabled={!n} onClick={()=>move(1)}>Move down</Button>
 </div><p className="mh-craft-error" role="alert">{error}</p><div className="mh-craft-footer">
  <Button kind="secondary" size="md" onClick={onCancel}>Cancel</Button><Button size="md" onClick={()=>{try{onApply(fromTree(query.getSerializedNodes()))}catch(e){setError(e.message)}}}>Apply layer order</Button>
 </div></>;
}
let root;
window.MHCraftPanel={mount(host,sections,onApply,onCancel){
 if(root)root.unmount();root=createRoot(host);
 root.render(<Editor resolver={{Canvas,Layer}}><div className="mh-craft-panel"><Frame><Element is={Canvas} canvas>{sections.map(toElement)}</Element></Frame><Controls onApply={onApply} onCancel={onCancel}/></div></Editor>);
},unmount(){if(root){root.unmount();root=null;}}};
