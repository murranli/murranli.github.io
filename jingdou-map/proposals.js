'use strict';
// 画板示例只在尚未维护提案的分支展示，不改动样式素材与用户标注。
const initialProposals={
 'IA02/0-2-0':[
  {title:'依据在场域流程中，承担的职责划分梯度',note:'轻反馈 > 强反馈 > 仪式感反馈',images:[]},
  {title:'在统一规范下，支持场域灵活配置',note:'',images:[]}
 ],
 'IP02/product':[
  {title:'京豆频道-商品卡片：缺少抵扣与实付金额关系表达',note:'',images:[]},
  {title:'支付完成：缺乏明确使用抵扣的感知',note:'',images:[]}
 ]
};
const drawer=$('#drawer'),drawerBody=$('#drawerBody'),solutions=$('#solutions');
const drawerGrip=$('#drawerGrip');
let drawerDrag=null;
function setDrawerWidth(percent){
 const width=Math.max(50,Math.min(100,percent));
 drawer.style.setProperty('--drawer-width',width+'vw');
 drawerGrip.setAttribute('aria-valuenow',Math.round(width));
 drawerGrip.setAttribute('aria-valuetext',Math.round(width)+'%');
}
drawerGrip.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary||drawerDrag)return;
 drawerGrip.setPointerCapture(e.pointerId);
 drawerDrag={id:e.pointerId,offset:e.clientX-drawer.getBoundingClientRect().left};
 drawerGrip.classList.add('dragging');
};
drawerGrip.onpointermove=e=>{
 if(drawerDrag?.id!==e.pointerId)return;
 setDrawerWidth(100*(1-(e.clientX-drawerDrag.offset)/innerWidth));
};
function stopDrawerDrag(){
 drawerDrag=null;
 drawerGrip.classList.remove('dragging');
}
drawerGrip.onlostpointercapture=stopDrawerDrag;
drawerGrip.ondblclick=()=>setDrawerWidth(50);
drawerGrip.onkeydown=e=>{
 const width=Number(drawerGrip.getAttribute('aria-valuenow'));
 const sizes={ArrowLeft:width+5,ArrowRight:width-5,Home:50,End:100};
 if(!Object.hasOwn(sizes,e.key))return;
 e.preventDefault();setDrawerWidth(sizes[e.key]);
};
let proposalKey='',proposalCode='',proposalTarget='';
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
 drawer.close();
 if(!isAsset(proposalCode)){
  if(pathId!==proposalTarget)showFlow(proposalTarget,proposalCode);
  return;
 }
 // 同一共享库保留当前入口，清除类型或场域限制，使所见数量与提案一致。
 if(active&&assetPoint(active.id)===proposalTarget){
  if(subtypeFilter!==null||location.hash.includes('?scene='))showPoint(active.id,false,full,0,null,issueFocus);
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
 if(!drawer.open){setDrawerWidth(50);drawer.showModal()}
 drawerBody.scrollTop=0;
}
drawer.onclose=()=>{
 if(drawer.open)return;
 stopDrawerDrag();
 if(drawer.contains(menu))hideMenu();
 cleanImages(solutions);
};
drawer.onclick=e=>{if(e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)drawer.close()};
function showNote(element,row){element.textContent=row.note}
function proposalPictures(article,row){
 const pictures=row.images.map(id=>({id,src:id,scene:row.title,crop:[0,0,1,1]}));
 for(const item of pictures){
  const img=new Image();
  img.alt=row.title;img.draggable=false;img.tabIndex=0;
  img.title='双击查看大图';img.setAttribute('aria-haspopup','dialog');
  const preview=()=>{if(!viewer.open)view(item,pictures)};
  img.ondblclick=preview;
  img.onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();preview()}
  };
  article.append(img);fillImage(img,item);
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
