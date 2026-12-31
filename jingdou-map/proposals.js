'use strict';
// 画板示例只在尚未维护提案的分支展示，不改动样式素材与用户标注。
const initialProposals={
 'IA02/0-2-0':[
  {title:'依据在场域流程中，承担的职责划分梯度',note:'轻反馈 > 强反馈 > 仪式感反馈'},
  {title:'在统一规范下，支持场域灵活配置',note:''}
 ],
 'IP02/product':[
  {title:'京豆频道-商品卡片：缺少抵扣与实付金额关系表达',note:''},
  {title:'支付完成：缺乏明确使用抵扣的感知',note:''}
 ]
};
const drawer=$('#drawer'),drawerBody=$('#drawerBody'),solutions=$('#solutions');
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
 if(!drawer.open)drawer.showModal();
 drawerBody.scrollTop=0;
}
drawer.onclose=()=>{
 if(drawer.open)return;
 if(drawer.contains(menu))hideMenu();
 cleanImages(solutions);
};
drawer.onclick=e=>{if(e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)drawer.close()};
function showNote(element,row){element.textContent=row.note}
function proposalModule(row,adjust){
 const article=document.createElement('article'),heading=document.createElement('h3');
 const title=document.createElement('span');title.textContent=row.title;
 heading.append(title,adjust);article.append(heading);
 if(row.note){
  const desc=document.createElement('div');desc.className='proposalNote';
  showNote(desc,row);article.append(desc);
 }
 solutions.append(article);
 return article;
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
