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
const drawer=$('#drawer'),drawerBody=$('#drawerBody'),solutions=$('#solutions'),evidence=$('#evidence');
let proposalKey='',proposalCode='',proposalTarget='';
const currentProposals=()=>initialProposals[proposalKey]??[];
function cleanImages(container){
 container.replaceChildren();
}
function evidenceRows(){
 if(isAsset(proposalCode)){
  return libraryRows(proposalTarget).map(row=>({row,linked:assetCodes(row).includes(proposalCode)}));
 }
 const seen=new Map();
 for(const node of paths[proposalTarget].nodes){
  for(const row of localRows(node)){
   const linked=codesFor(node,row).includes(proposalCode);
   if(!seen.has(row.id)||linked)seen.set(row.id,{row,linked});
  }
 }
 return [...seen.values()];
}
function renderEvidence(onlyLinked=false){
 cleanImages(evidence);
 const data=evidenceRows(),associated=data.filter(d=>d.linked);
 const items=(onlyLinked?associated:data).map(d=>d.row);
 const tabs=document.createElement('div');tabs.className='filterRow';
 for(const [flag,title,count] of [[false,'全部样式',data.length],[true,'关联问题的样式',associated.length]]){
  const btn=action(title+' '+count,()=>renderEvidence(flag));btn.setAttribute('aria-pressed',flag===onlyLinked);tabs.append(btn);
 }
 evidence.append(tabs);
 const grid=document.createElement('div');grid.className='evidenceGrid';evidence.append(grid);
 if(!items.length)grid.textContent=onlyLinked?'暂无关联样式':'暂无样式';
 for(const row of items){
  const tile=action('',()=>view(row,items));
  const img=new Image();img.alt=row.scene;tile.append(img);
  const label=document.createElement('span');label.textContent=points[row.point].name+' · '+row.scene;tile.append(label);
  const note=row.issue;
  if(note){const noteText=document.createElement('small');noteText.textContent=note;tile.append(noteText)}
  grid.append(tile);fillImage(img,row);
 }
}
$('#currentStyles').onclick=()=>{
 evidence.hidden=!evidence.hidden;$('#currentStyles').setAttribute('aria-expanded',!evidence.hidden);
 if(!evidence.hidden)renderEvidence();else cleanImages(evidence);
};
function openProposal(code,key){
 hideMenu();
 proposalCode=code;proposalTarget=key;proposalKey=code+'/'+key;
 const desc=$('#drawerIssue');desc.innerHTML=badge(code);desc.append(issues[code][2]);
 const title=$('#drawerTitle');title.replaceChildren();
 if(isAsset(code)){
  const ids=assetBranches(code);
  if(ids.length>1){
   const pick=document.createElement('select');pick.setAttribute('aria-label','切换提案触点');
   for(const id of ids)pick.add(new Option(points[id].name,id));
   pick.value=key;pick.onchange=()=>openProposal(code,pick.value);title.append(pick);
  }else title.textContent=points[key].name;
 }else title.textContent=paths[key].name;
 cleanImages(evidence);evidence.hidden=true;
 $('#currentStyles').setAttribute('aria-expanded','false');
 $('#currentStyles').textContent='平台现状（收录'+evidenceRows().length+'）';
 renderProposals();
 if(!drawer.open)drawer.showModal();
 drawerBody.scrollTop=0;
}
drawer.onclose=()=>{cleanImages(solutions);cleanImages(evidence)};
drawer.onclick=e=>{if(e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)drawer.close()};
function renderProposals(){
 solutions.replaceChildren();
 const rows=currentProposals();
 if(!rows.length){
  const empty=document.createElement('p');empty.className='noProposal';
  empty.textContent='暂无设计提案';solutions.append(empty);
 }
 rows.forEach(({title,note},i)=>{
  const article=document.createElement('article'),h=document.createElement('h3');
  h.textContent=(i+1)+'  '+title;article.append(h);
  if(note){
   const box=document.createElement('p');box.className='idea';box.textContent=note;article.append(box);
  }
  solutions.append(article);
 });
}
