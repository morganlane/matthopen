const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const icons=require('@carbon/icons-react');
const map={undo:'Undo',redo:'Redo',cut:'Cut',copy:'Copy',paste:'Paste',bold:'TextBold',italic:'TextItalic',underline:'TextUnderline',strikeThrough:'TextStrikethrough',foreColor:'TextColor',hiliteColor:'TextHighlight',removeFormat:'TextClearFormat',justifyLeft:'TextAlignLeft',justifyCenter:'TextAlignCenter',justifyRight:'TextAlignRight',justifyFull:'TextAlignJustify',insertUnorderedList:'ListBulleted',insertOrderedList:'ListNumbered',outdent:'TextIndentLess',indent:'TextIndentMore',createLink:'Link',unlink:'Unlink',attachment:'Attachment',quote:'Quotes',table:'TableAdd',checklist:'ListChecked',delete:'Delete'};
const result=Object.fromEntries(Object.entries(map).map(([key,name])=>[key,renderToStaticMarkup(React.createElement(icons[name],{size:20,'aria-hidden':true,focusable:false}))]));
require('fs').writeFileSync('admin/vendor/carbon-icons.js','/* Generated from @carbon/icons-react (Apache-2.0). */\nwindow.MHCarbonIcons='+JSON.stringify(result)+';\n');
