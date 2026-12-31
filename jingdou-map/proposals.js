'use strict';
// 画板示例只在尚未维护提案的分支展示，不改动样式素材与用户标注。
const initialProposals={
 'IA02/0-2-0':[
  {
    "title": "依据流程衔接位置，划分反馈梯度",
    "note": "轻反馈：在页面内有“获豆总额”情况下，动效快速引导“下一步”；\n基础反馈：Toast，明确的“单次获豆额度”，落点可与页面动效衔接；\n强反馈：模态弹窗。需用户手动点击确认，增加记忆感知。\n\n注：IP情感化增强，暂仅在“京豆频道”内实验，避免干扰合作场域心智。",
    "richNote": "<b>轻反馈：</b>在页面内有“获豆总额”情况下，动效快速引导“下一步”；<br><b>基础反馈：</b>Toast，明确的“单次获豆额度”，落点可与页面动效衔接；<br><b>强反馈：</b>模态弹窗。需用户手动点击确认，增加记忆感知。<div><br>注：IP情感化增强，暂仅在“京豆频道”内实验，避免干扰合作场域心智。</div>",
    "images": [
      "media/feedback-1.png"
    ]
  },
  {
    "title": "统一规范，支持场域灵活选配",
    "note": "满足基础约束，京豆元素与氛围背景支持灵活配置",
    "richNote": "满足基础约束，京豆元素与氛围背景支持灵活配置",
    "images": [
      "media/feedback-2.png"
    ]
  },
  {
    "title": "获豆反馈与任务引导顺承",
    "note": "在同一容器内，同时呈现获豆反馈与引导，即削弱获豆感知，也影响任务表达。建议：将获豆反馈与任务引导，分为自动顺承过渡的2个独立部分",
    "richNote": "在同一容器内，同时呈现获豆反馈与引导，即削弱获豆感知，也影响任务表达。建议：将获豆反馈与任务引导，分为自动顺承过渡的2个独立部分",
    "images": [
      "media/feedback-3.png"
    ]
  }
],
 'IP02/product':[
  {title:'京豆频道-商品卡片：缺少抵扣与实付金额关系表达',note:'',images:[]},
  {title:'支付完成：缺乏明确使用抵扣的感知',note:'',images:[]}
 ]
};
const drawer=$('#drawer'),drawerBody=$('#drawerBody'),solutions=$('#solutions');
const drawerGrip=$('#drawerGrip');
const splitButton=$('#proposalPage');
const isSplit=()=>document.body.classList.contains('split');
let drawerDrag=null,overlayWidth=50,splitWidth=50;
function setDrawerWidth(percent){
 const split=isSplit();
 // 分栏时为两侧留出阅读空间，小屏按比例限制拖动范围。
 const min=split?Math.min(44,Math.ceil(30000/innerWidth)):50,max=split?100-min:90;
 const width=Math.max(min,Math.min(max,percent));
 if(split){
  splitWidth=width;
  document.body.style.setProperty('--split-width',width+'vw');
 }else{
  overlayWidth=width;
  drawer.style.setProperty('--drawer-width',width+'vw');
 }
 drawerGrip.setAttribute('aria-valuemin',min);
 drawerGrip.setAttribute('aria-valuemax',max);
 drawerGrip.setAttribute('aria-valuenow',Math.round(width));
 drawerGrip.setAttribute('aria-valuetext',Math.round(width)+'%');
}
window.addEventListener('resize',()=>{if(isSplit())setDrawerWidth(splitWidth)});
drawerGrip.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary||drawerDrag)return;
 // 避免分隔线下方的截图启动原生拖放，打断指针捕获。
 e.preventDefault();
 drawerGrip.focus({preventScroll:true});
 drawerGrip.setPointerCapture(e.pointerId);
 drawerDrag={id:e.pointerId,offset:e.clientX-drawer.getBoundingClientRect().left};
 drawerGrip.classList.add('dragging');
};
document.addEventListener('dragstart',e=>{if(drawerDrag)e.preventDefault()},true);
function resizeDrawer(e){
 if(drawerDrag?.id!==e.pointerId)return;
 setDrawerWidth(100*(1-(e.clientX-drawerDrag.offset)/innerWidth));
}
drawerGrip.onpointermove=e=>{
 if(e.buttons&1)resizeDrawer(e);
 else if(drawerDrag?.id===e.pointerId)stopDrawerDrag();
};
drawerGrip.onpointerup=e=>{
 if(drawerDrag?.id!==e.pointerId)return;
 resizeDrawer(e);
 stopDrawerDrag();
};
drawerGrip.onpointercancel=stopDrawerDrag;
function stopDrawerDrag(){
 drawerDrag=null;
 drawerGrip.classList.remove('dragging');
}
drawerGrip.onlostpointercapture=stopDrawerDrag;
drawerGrip.ondblclick=()=>setDrawerWidth(50);
drawerGrip.onkeydown=e=>{
 const width=Number(drawerGrip.getAttribute('aria-valuenow'));
 const sizes={ArrowLeft:width+5,ArrowRight:width-5,Home:0,End:100};
 if(!Object.hasOwn(sizes,e.key))return;
 e.preventDefault();setDrawerWidth(sizes[e.key]);
};
let proposalKey='',proposalCode='',proposalTarget='';
function setSplit(enabled){
 stopDrawerDrag();
 document.body.classList.toggle('split',enabled);
 if(!enabled)document.body.style.removeProperty('--split-width');
 splitButton.title=enabled?'切换为浮层':'切换为左右分栏';
 splitButton.setAttribute('aria-label',splitButton.title);
 splitButton.setAttribute('aria-pressed',String(enabled));
 setDrawerWidth(enabled?splitWidth:overlayWidth);
}
function resetSplit(){
 if(isSplit())setSplit(false);
 splitWidth=50;
}
splitButton.onclick=()=>{
 hideMenu();
 const scroll=drawerBody.scrollTop,split=!isSplit();
 // 复用同一个对话框及其内容。分栏时解除模态，左侧页面可独立操作。
 drawer.close();
 setSplit(split);
 if(split)drawer.show();else drawer.showModal();
 splitButton.focus({preventScroll:true});
 drawerBody.scrollTop=scroll;
};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!e.defaultPrevented&&isSplit()&&drawer.open&&!$('dialog:modal'))drawer.close();
});
function showProposalPage(code,key){
 if(!Object.hasOwn(issues,code))return false;
 const valid=isAsset(code)?assetBranches(code).includes(key):Object.hasOwn(paths,key)&&pathIssues(key).includes(code);
 if(!valid)return false;
 // 兼容已分享的独立页链接，同时还原左侧对应的资产或流程。
 if(isAsset(code))showPoint(key,false,false,0,null,code);
 else{
  showFlow(key,code,false);
 }
 openProposal(code,key);
 return true;
}
const currentProposals=()=>initialProposals[proposalKey]??[];
function cleanImages(container){
 container.replaceChildren();
}
function platformCount(){
 if(isAsset(proposalCode))return libraryRows(proposalTarget).length;
 const rows=paths[proposalTarget].nodes.flatMap(localRows);
 return new Set(rows.map(row=>row.id)).size;
}
$('#currentStyles').onclick=()=>{
 if(!isSplit())drawer.close();
 if(!isAsset(proposalCode)){
  if(pathId!==proposalTarget)showFlow(proposalTarget,proposalCode);
  return;
 }
 // 同一共享库保留当前入口，清除类型或场域限制，使所见数量与提案一致。
 if(active&&assetPoint(active.id)===proposalTarget){
  if(subtypeFilter!==null||sceneFilter)showPoint(active.id,false,full,0,null,issueFocus);
  return;
 }
 showPoint(proposalTarget,true,active?full:false,0,null,proposalCode);
};
function proposalPicker(code,key,ids){
 const button=action(points[key].name,event=>{
  const options=ids.map(id=>[points[id].name,()=>{
   if(id!==key)openProposal(code,id);
   $('#drawerTitle button')?.focus({preventScroll:true});
  },id===key?'checked':'']);
  popup(button,options);
  if(!event.detail&&!menu.hidden)menu.querySelector('.checked')?.focus({preventScroll:true});
 });
 button.setAttribute('aria-haspopup','menu');
 button.setAttribute('aria-expanded','false');
 button.setAttribute('aria-controls','menu');
 button.setAttribute('aria-label','切换提案触点，当前为'+points[key].name);
 return button;
}
function openProposal(code,key){
 hideMenu();
 proposalCode=code;proposalTarget=key;proposalKey=code+'/'+key;
 const desc=$('#drawerIssue');desc.innerHTML=badge(code);desc.append(issues[code][2]);
 const title=$('#drawerTitle');title.replaceChildren();
 if(isAsset(code)){
  const ids=assetBranches(code);
  if(ids.length>1)title.append(proposalPicker(code,key,ids));
  else title.textContent=points[key].name;
 }else title.textContent=paths[key].name;
 $('#currentStyles').textContent='平台现状（收录'+platformCount()+'）';
 renderProposals();
 if(!drawer.open){
  if(isSplit())drawer.show();
  else{setDrawerWidth(50);drawer.showModal()}
 }
 drawerBody.scrollTop=0;
 history.replaceState(history.state,'',proposalLink());
}
drawer.onclose=()=>{
 if(drawer.open)return;
 stopDrawerDrag();resetSplit();
 if(location.hash.startsWith('#proposal/')||new URLSearchParams(location.search).has('proposal'))remember();
 if(drawer.contains(menu))hideMenu();
 cleanImages(solutions);
};
drawer.onclick=e=>{if(!isSplit()&&e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)drawer.close()};
// 只复制允许的排版和文本。来自粘贴、旧记录和备份的内容都不带样式属性、链接或外部图片。
function cleanNote(html){
 const template=document.createElement('template'),output=document.createElement('div');
 template.innerHTML=html;
 function copy(source,target){
  for(const node of source.childNodes){
   if(node.nodeType===Node.TEXT_NODE){target.append(node.data);continue}
   if(node.nodeType!==Node.ELEMENT_NODE||/^(SCRIPT|STYLE|TEMPLATE|IFRAME|OBJECT|SVG|MATH)$/i.test(node.tagName))continue;
   const tag=node.tagName.toLowerCase();
   if(!['b','strong','i','em','u','ul','ol','li','div','p','br'].includes(tag)){copy(node,target);continue}
   const el=document.createElement(tag);target.append(el);copy(node,el);
  }
 }
 copy(template.content,output);
 return output.innerHTML;
}
function showNote(element,{note='',richNote=''}){
 if(richNote)element.innerHTML=cleanNote(richNote);
 else element.textContent=note;
}
function proposalPictures(article,row){
 for(const id of row.images){
  const img=new Image();
  img.alt=row.title;img.draggable=false;
  article.append(img);fillImage(img,{src:id});
 }
}
function proposalModule(row,adjust){
 const article=document.createElement('article'),heading=document.createElement('h3');
 const title=document.createElement('span');title.textContent=row.title;
 heading.append(title,adjust);article.append(heading);
 if(row.note){
  const desc=document.createElement('div');desc.className='proposalNote';
  showNote(desc,row);article.append(desc);
 }
 solutions.append(article);
 proposalPictures(article,row);
}
function renderProposals(){
 solutions.replaceChildren();
 const rows=currentProposals();
 if(!rows.length){
  const empty=document.createElement('p');empty.className='noProposal';
  empty.textContent='暂无设计提案';solutions.append(empty);
 }
 for(const row of rows){
  const adjust=action('调整',null);adjust.setAttribute('aria-disabled','true');
  proposalModule(row,adjust);
 }
}

// 分享链接只包含问题和分支，接收方无需保留发送方的筛选、滚动或浏览历史。
function proposalLink(){
 const url=new URL(location.href);
 url.hash='';url.search='';
 if(url.protocol==='file:')url.hash='proposal/'+proposalKey;
 else url.search='proposal='+proposalKey;
 return url.href;
}
function pageLink(hash,includeProposal=drawer.open){
 if(includeProposal)return proposalLink();
 const url=new URL(location.href);
 if(url.searchParams.has('proposal'))url.searchParams.delete('proposal');
 url.hash=hash;
 return url.href;
}
function backgroundHash(){
 if(active)return pointURL(active.id,issueFocus);
 if(pathId)return '#flow/'+pathId+(issueFocus?'/'+issueFocus:'');
 return location.hash;
}
function restoreSharedProposal(){
 const key=new URLSearchParams(location.search).get('proposal');
 if(key===null)return false;
 const parts=key.split('/');
 if(parts.length===2&&showProposalPage(...parts))return true;
 history.replaceState(history.state,'',pageLink('',false));
 return false;
}
$('#copyProposal').onclick=async()=>{
 const link=proposalLink();
 try{
  await navigator.clipboard.writeText(link);
  toast('提案链接已复制');
 }catch{
  toast('请直接复制地址栏中的提案链接');
 }
};
