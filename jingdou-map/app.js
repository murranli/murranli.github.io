'use strict';
const menu=$('#menu'),scroller=$('#scroll'),world=$('#world'),feed=$('#feed'),cards=$('#cards');
const map=$('#map'),diagram=$('#diagram'),columns=$('#columns'),subject=$('#subject');
const flowBoard=$('#flowBoard'),issueBoard=$('#issueBoard'),viewButtons=all('#mapViews button');
const scenario=$('#scenario'),strip=$('#strip');
const labels={map:['平台现状','功能价值','流程触点'],issues:['问题总览','优化目标','维度拆解','问题收录'],flows:['场域流程','用户诉求','流程节点']};
let mode='map',area='channel',pathId=null,issueFocus='',lastMap={},choices={};
const siteTitle=$('h1').textContent;
let sceneFilter=null;
let subtypeFilter=null,active=null,expanded=new Set([0]),full=false,toastTimer,issueTimer,owner;
function toast(msg,delay=2900){
 const el=$('#toast');
 const target=$('dialog[open]')||document.body;
 if(el.parentNode!==target)target.append(el);
 clearTimeout(toastTimer);el.hidden=false;el.textContent=msg;
 toastTimer=setTimeout(()=>el.hidden=true,delay);
}
all('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
function hideMenu(){
 clearTimeout(issueTimer);
 $('#mapViews').hidden=true;$('#mode').setAttribute('aria-expanded','false');
 delete $('#codes').dataset.pinned;$('#dictionary').hidden=true;$('#codes').setAttribute('aria-expanded','false');
 menu.hidden=true;owner?.setAttribute('aria-expanded','false');
 if(menu.parentElement!==document.body)document.body.append(menu);
 const arrow=owner?.querySelector('.angle');
 if(arrow)arrow.src='assets/1-1-img1.svg';
 owner=null;
}
function popup(target,options,{note,right=false,anchorX}={}){
 if(owner===target){hideMenu();return}
 hideMenu();owner=target;target.setAttribute('aria-expanded','true');
 // 模态框外的元素不可交互，触点菜单与当前提案放在同一层。
 const modal=target.closest('dialog');
 if(modal)modal.append(menu);
 const arrow=target.querySelector('.angle');
 if(arrow)arrow.src='assets/map/9-img1.svg';
 const r=target.getBoundingClientRect();menu.replaceChildren();
 if(note){const p=document.createElement('p');p.textContent=note;menu.append(p)}
 for(const [label,action,style] of options){
  const b=document.createElement('button');b.role='menuitem';b.textContent=label;b.className=style||'';
  if(action)b.onclick=()=>{hideMenu();action()};
  else b.setAttribute('aria-disabled','true');
  menu.append(b);
 }
 menu.hidden=false;
 const pane=modal||target.closest('main,header');
 const w=menu.offsetWidth,h=menu.offsetHeight;
 const left=right?r.right-w:Math.max(r.left,(anchorX??r.left)-w+24);
 const bounds=modal?.getBoundingClientRect();
 const dx=modal?bounds.left+modal.clientLeft:0,dy=modal?bounds.top+modal.clientTop:0;
 menu.style.left=Math.max(8,Math.min(left-dx,(pane?.clientWidth??innerWidth)-w-8))+'px';
 const t=r.bottom+7;
 const above=r.top-h-6;
 menu.style.top=Math.max(8,(t+h<=innerHeight-8?t:above>=8?above:innerHeight-h-8)-dy)+'px';
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#mapViews,#mode,#codes,#dictionary,#menu')&&!owner?.contains(e.target))hideMenu()});
document.addEventListener('scroll',e=>{if(e.target!==menu)hideMenu()},true);
document.addEventListener('keydown',e=>{
 if(menu.hidden){if(e.key==='Escape')hideMenu();return}
 if(e.key==='Escape'){e.preventDefault();owner?.focus({preventScroll:true});hideMenu()}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  const bs=all('#menu button'),i=bs.indexOf(document.activeElement);
  if(!bs.length)return;
  e.preventDefault();
  bs[(i+(e.key==='ArrowDown'?1:bs.length-1)+bs.length)%bs.length].focus();
 }
});
let mapSummary;
$('#archive').onclick=e=>popup(e.currentTarget,[['导出备份 ZIP',null],['导入备份 ZIP',null]],{right:true});
// 共享入口只对应一种已填写的类型时自动选中，名称变化不影响归属。
function entryType(id){
 if(!sharedFor(id))return null;
 const names=mapSummary.byPoint.get(id).types;
 return names.size===1?names.values().next().value:null;
}
function refreshMeta(){
 $('time').textContent=library.date;
 $('#styleTotal').textContent=library.items.length+' 张样式';
 mapSummary=summarizeItems(library.items);
 all('.sceneCount').forEach((el,i)=>el.textContent=mapSummary.byGroup[i].size);
 all('.touch').forEach(t=>{
  const p=points[t.dataset.id],{types,total}=mapSummary.byPoint.get(p.id);
  const classes=total?Math.max(1,types.size):0;
  t.querySelector('.styleCount').textContent=total?(classes>1?classes+'类 ':'')+'('+total+')':'0';
  t.setAttribute('aria-label',p.name+'，'+classes+'类，'+total+'个样式');
 });
}
const valueInfo=$('#valueInfo');
let infoOwner,infoTimer;
function hideValueInfo(){
 clearTimeout(infoTimer);
 infoOwner?.removeAttribute('aria-describedby');
 infoOwner=null;valueInfo.hidden=true;
}
function leaveValueInfo(){
 clearTimeout(infoTimer);
 infoTimer=setTimeout(hideValueInfo,160);
}
function sceneSection(scenes){
 const section=document.createElement('section'),heading=document.createElement('h3');
 const count=document.createElement('span');
 count.textContent=scenes.size;heading.append('收录场域',count);section.append(heading);
 const list=document.createElement('ul');
 for(const name of scenes.values()){
  const chip=document.createElement('li');
  chip.textContent=name;
  list.append(chip);
 }
 if(scenes.size)section.append(list);
 else{
  const p=document.createElement('p');p.textContent='暂未收录场域';section.append(p);
 }
 return section;
}
function showValueInfo(card,index){
 if(active||!mapSummary||!menu.hidden||$('dialog[open]'))return;
 valueInfo.replaceChildren(sceneSection(mapSummary.byGroup[index]));
 infoOwner=card;card.setAttribute('aria-describedby','valueInfo');
 valueInfo.hidden=false;valueInfo.scrollTop=0;
 // 浮层位于缩放画布外，优先避开右侧流程。两侧都放不下时改用上下方。
 const r=card.getBoundingClientRect(),gap=12,roomLeft=r.left-2*gap;
 valueInfo.style.maxWidth=expanded.size&&roomLeft>=176?Math.floor(roomLeft)+'px':'';
 const w=valueInfo.offsetWidth;
 const before=r.left-w-gap,after=r.right+gap;
 const fitsLeft=before>=gap,fitsRight=after+w<=innerWidth-gap;
 const clampX=x=>Math.max(gap,Math.min(x,innerWidth-w-gap));
 let x,y;
 valueInfo.style.maxHeight='';
 if(fitsLeft||fitsRight){
  x=fitsLeft&&(!fitsRight||expanded.size)?before:after;
  y=Math.max(gap,Math.min(r.top,innerHeight-gap-valueInfo.offsetHeight));
 }else{
  const above=r.top>innerHeight-r.bottom;
  const space=(above?r.top:innerHeight-r.bottom)-2*gap;
  valueInfo.style.maxHeight=Math.max(60,Math.min(420,space))+'px';
  x=clampX(r.left+(r.width-w)/2);
  y=above?r.top-gap-valueInfo.offsetHeight:r.bottom+gap;
 }
 valueInfo.style.left=Math.round(x)+'px';valueInfo.style.top=Math.round(y)+'px';
}
function bindValueInfo(card,index){
 const enter=()=>{
  clearTimeout(infoTimer);
  if(infoOwner===card)return;
  hideValueInfo();
  infoTimer=setTimeout(()=>showValueInfo(card,index),260);
 };
 card.onpointerenter=e=>{if(e.pointerType!=='touch')enter()};
 card.onpointerleave=leaveValueInfo;
 card.onfocus=()=>{if(card.matches(':focus-visible'))enter()};
 card.onblur=hideValueInfo;
}
valueInfo.onpointerenter=()=>clearTimeout(infoTimer);
valueInfo.onpointerleave=leaveValueInfo;
document.addEventListener('pointerdown',e=>{if(!valueInfo.contains(e.target))hideValueInfo()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideValueInfo()});
window.addEventListener('blur',hideValueInfo);
scroller.addEventListener('scroll',hideValueInfo);
// 连线随第一阶段的实际行数伸缩。任务分支连接第二列的两个出口。
function stageWire(rows){
 let d='M0 .5H36M211 .5H247';
 if(rows>1)d+='M18.5 .5v'+54*(rows-1);
 for(let r=1;r<rows;r++)d+='M0 '+(54*r+.5)+'H18.5';
 return '<svg class="wire" width="247" height="'+(54*(rows-1)+1)+'" aria-hidden="true"><path d="'+d+'" stroke="var(--green)" fill="none"/></svg>';
}
function buildMap(){
 groups.forEach(([kind,name,stages],i)=>{
  const stageHTML=([title,...names],s)=>{
   if(i<2&&s===2)title='获豆反馈';
   const tags=names.map((name,k)=>{
    const id=pointId(i,s,k),solid=points[id].solid;
    if(!solid)return '';
    return '<button class="touch'+(solid?'':' dashed')+'" data-id="'+id+'" '+(solid?'':'aria-disabled="true"')+'>'+name+'<span class="styleCount"></span></button>';
   }).join('');
   const fork=i===1&&s===0
    ?'<svg class="taskFork" width="36" height="55" aria-hidden="true"><path d="M0 .5H36M18.5 .5V54.5M0 54.5H36" stroke="currentColor" fill="none"/></svg>':'';
   return '<div class="stage"><h2><span>P-'+phaseCodes[i][s]+'</span>'+title+'</h2><div class="points">'+tags+fork+'</div></div>';
  };
  const parts=stages.map(stageHTML);
  const split=i===3;
  const route=(label,items)=>'<div class="deductionRoute" role="group" aria-label="'+label+'">'+items.join('')+'</div>';
  const html=split
   ?route('商品抵扣',parts.slice(0,3))+route('游戏代币',parts.slice(3))
   :(i===0?figure('0-imgGroup5','wire'):stageWire(i===1?2:stages[0].length-1))+parts.join('');
  flowBoard.insertAdjacentHTML('beforeend',
   '<div class="stem"></div><button class="value" aria-controls="branch'+i+'">'+
   '<span class="kind"><img alt="">'+kind+'<img alt=""></span><strong>'+name+'</strong>'+
   '<span class="stats">收录场域<b class="sceneCount">0</b></span></button>'+
   '<section class="branch'+(i===1?' task':split?' deduction':'')+'" id="branch'+i+'" aria-label="'+name+'流程" inert>'+
   html+
   '</section><img alt="" class="link" src="assets/map/0-imgFrame134.svg">');
 });
 all('.value').forEach((el,i)=>{
  bindValueInfo(el,i);
  el.onclick=()=>{
   if(expanded.has(i))expanded.delete(i);else expanded.add(i);
   layout(i);remember();
  };
 });
 all('.touch').forEach(t=>{
  const p=points[t.dataset.id];
  if(p.solid)t.onclick=()=>showPoint(p.id,true);
 });
}
function setTop(node,y){node.style.top=y+'px'}

// 纵向布局只用内容本身的尺寸。两条轨道分别留出间距，展开的卡片与
// 面板沿同一个水平连接点相交。先求最早可放置的位置，再反向分配空隙。
function packRows(heights,open,cardHeight,gap=30){
 const step=cardHeight+gap,values=[],branches=[];
 let nextBranch=0;
 for(let i=0;i<heights.length;i++){
  const top=i?values[i-1]+step:0;
  values[i]=top;
  if(!open.has(i))continue;
  const h=heights[i];
  branches[i]=Math.max(nextBranch,top+cardHeight-h);
  values[i]=Math.max(top,branches[i]);
  nextBranch=branches[i]+h+gap;
 }
 const height=Math.max(values.at(-1)+cardHeight,nextBranch-gap);
 let bound=height,limit=height-cardHeight;
 for(let i=heights.length-1;i>=0;i--){
  if(open.has(i)){
   const last=bound-heights[i];
   limit=Math.min(limit,last+heights[i]-cardHeight);
   values[i]=(values[i]+limit)/2;
   branches[i]=Math.min(last,values[i]);
   bound=branches[i]-gap;
  }else{
   values[i]=(values[i]+limit)/2;
   branches[i]=values[i];
  }
  limit=values[i]-step;
 }
 return {values,branches,height};
}

// 只把可见节点计入包围框。优先使用原尺寸，先消化边距，最后才允许滚动。
function fitMap(width,height,viewW,viewH,scaleWidth=width){
 const scale=Math.max(.8,Math.min(1,(viewW-16)/scaleWidth,(viewH-16)/height));
 function axis(size,available,margin){
  const used=size*scale,overflow=used>available+.01;
  const length=overflow?Math.ceil(used+margin*2):available;
  return {length,offset:(length-used)/2,overflow};
 }
 return {scale,x:axis(width,viewW,24),y:axis(height,viewH,24)};
}

const minIssueWidth=1050; // 前三列和连线占 686px，问题卡至少 364px，可放两行文字。
function fitWorld(width,height){
 // 全收起时仍以内容居中，为右侧问题树预留对称的缩放空间。
 const scaleWidth=Math.max(width,2*minIssueWidth-width);
 // 先按无滚动条的容器尺寸计算。某个方向溢出后，用实际剩余空间再次测量，
 // 避免系统非悬浮滚动条挤出另一条滚动条。无溢出方向始终跟随容器。
 let viewW=scroller.offsetWidth,viewH=scroller.offsetHeight,fit;
 for(let pass=0;pass<3;pass++){
  fit=fitMap(width,height,viewW,viewH,scaleWidth);
  if(width<minIssueWidth&&!fit.x.overflow){
   fit.x.offset=Math.min(fit.x.offset,Math.max(8,viewW-minIssueWidth*fit.scale-8));
  }
  world.style.width=fit.x.overflow?fit.x.length+'px':'100%';
  world.style.height=fit.y.overflow?fit.y.length+'px':'100%';
  if(scroller.clientWidth===viewW&&scroller.clientHeight===viewH)break;
  viewW=scroller.clientWidth;viewH=scroller.clientHeight;
 }
 return {...fit,viewW,viewH};
}
// 沿用现状图的坐标和缩放，包括滚动条所占的宽度。仅按问题树的实际范围调整可滚动区域。
function fitIssues({x,y,scale,viewW},center){
 const scroll=lastMap;
 x.offset=Math.max(0,x.offset-(scroll?.x||0));
 const width=Math.max(minIssueWidth,Math.min(1268,(viewW-x.offset-8)/scale));
 issueBoard.style.setProperty('--issue-width',width+'px');
 const right=x.offset+width*scale;
 x.overflow=right>viewW+.01;
 world.style.width=x.overflow?Math.ceil(right+24)+'px':'100%';

 const h=issueBoard.offsetHeight*scale,available=scroller.clientHeight;
 const desired=y.offset+center*scale-(scroll?.y||0)-h/2;
 y.overflow=h>available+.01;
 world.style.height=y.overflow?Math.ceil(h+48)+'px':'100%';
 const gap=Math.min(8,(available-h)/2);
 const top=y.overflow?24:Math.max(gap,Math.min(desired,available-h-gap));
 y.offset=top+h/2-center*scale;
}
// 列名和图共享横向坐标，字号保持不变。
function placeDiagram(dx,dy,scale,anchors){
 diagram.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')';
 map.style.setProperty('--origin-x',(dx+anchors[0]*scale)+'px');
 [...columns.children].forEach((label,i)=>{
  label.style.transform='translateX('+(dx+anchors[i]*scale)+'px)';
 });
}
function layout(changed=-1){
 hideValueInfo();
 if(matchMedia('(max-width:720px)').matches){
  map.classList.toggle('collapsed',mode==='map'&&!expanded.size);
  all('.value').forEach((card,i)=>{
   const on=expanded.has(i),imgs=card.querySelectorAll('img');
   card.classList.toggle('open',on);card.setAttribute('aria-expanded',on);
   $('#branch'+i).inert=!on;
   imgs[0].src='assets/1-1-img.svg';imgs[1].src=on?'assets/map/0-img5.svg':'assets/1-1-img1.svg';
  });
  return;
 }
 const panels=all('.branch'),values=all('.value'),links=all('.link'),stems=all('.stem');
 const cardH=values[0].offsetHeight,heights=panels.map(el=>el.offsetHeight);
 const rows=packRows(heights,expanded,cardH);
 const v=rows.values,b=rows.branches;
 const left=mode==='flows'?scenario.offsetLeft:subject.offsetLeft;
 const right=expanded.size?Math.max(...panels.map((el,i)=>expanded.has(i)?el.offsetLeft+el.offsetWidth:0)):
  $('#flows').offsetLeft+$('#flows svg').width.baseVal.value;
 const center=(v[0]+v.at(-1)+cardH)/2;
 const fit=fitWorld(right-left,rows.height);
 if(mode==='issues'){fitIssues(fit,center);drawIssueWires()}
 if(mode==='flows'){
  const view=fitMap(scenario.offsetWidth,scenario.offsetHeight,scroller.clientWidth,scroller.clientHeight);
  Object.assign(fit,view);fit.y.offset-=center*fit.scale-scenario.offsetHeight*fit.scale/2;
  world.style.width=fit.x.overflow?fit.x.length+'px':'100%';
  world.style.height=fit.y.overflow?fit.y.length+'px':'100%';
  setTop(scenario,center-scenario.offsetHeight/2);
 }
 const {x,y,scale,viewW,viewH}=fit;
 const animate=changed>=0;
 map.classList.toggle('instant',!animate);
 map.classList.toggle('collapsed',mode==='map'&&!expanded.size);
 const anchors=mode==='map'?[values[0].offsetLeft+15,panels[0].offsetLeft+26]:
  mode==='issues'?[left+257,left+466,left+706]:[left+218,left+366];
 placeDiagram(x.offset-left*scale,y.offset,scale,[left+18,...anchors]);
 setTop(subject,center-subject.offsetHeight/2);
 setTop(issueBoard,center-issueBoard.offsetHeight/2);
 setTop($('#tree'),v[0]+cardH/2-1);
 $('#tree').style.height=(v.at(-1)-v[0]+2)+'px';
 setTop($('#flows'),v[0]+24);
 $('#flows').style.opacity=expanded.size?0:1;
 $('#flows').setAttribute('aria-hidden',!!expanded.size);
 values.forEach((el,i)=>{
  const on=expanded.has(i),panel=panels[i],mid=v[i]+cardH/2;
  setTop(el,v[i]);setTop(links[i],mid-3);setTop(stems[i],mid-1);setTop(panel,b[i]);
  el.classList.toggle('open',on);el.setAttribute('aria-expanded',on);
  const imgs=el.querySelectorAll('img');
  imgs[0].src='assets/1-1-img.svg';imgs[1].src=on?'assets/map/0-img5.svg':'assets/1-1-img1.svg';
  panel.inert=!on;links[i].style.opacity=on?1:0;
 });
 if(!animate){world.offsetHeight;map.classList.remove('instant')}
 // 能一屏展示时清除历史滚动。溢出时只移动足以看到刚展开分支的距离。
 const reveal=(axis,scroll,lo,hi,available)=>{
  if(!axis.overflow)return 0;
  const a=axis.offset+lo*scale-12,z=axis.offset+hi*scale+12;
  return Math.min(a,Math.max(scroll,z-available));
 };
 if(!x.overflow)scroller.scrollLeft=0;
 if(!y.overflow)scroller.scrollTop=0;
 if(animate&&expanded.has(changed)&&(x.overflow||y.overflow)){
  const panel=panels[changed],start=panel.offsetLeft-left;
  const targetX=reveal(x,scroller.scrollLeft,start,start+panel.offsetWidth,viewW);
  const targetY=reveal(y,scroller.scrollTop,b[changed],b[changed]+heights[changed],viewH);
  scroller.scrollTo({top:targetY,left:targetX,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }
 syncColumns();
}
function syncColumns(){
 columns.style.transform='translateX('+(-scroller.scrollLeft)+'px)';
 map.style.setProperty('--pan-x',scroller.scrollLeft+'px');
}
scroller.onscroll=syncColumns;
window.addEventListener('resize',()=>{hideMenu();layout()});
function pointURL(id,focus){
 return '#point/'+id+(focus?'/'+focus:'')+(sceneFilter?'?scene='+encodeURIComponent(sceneFilter):'');
}
function remember(leaving=false){
 const state={canBack:!!history.state?.canBack,open:[...expanded],area,choices,lastMap};
 if(active)Object.assign(state,{id:active.id,full,subtypeFilter,y:feed.scrollTop});
 else if(pathId)state.x=strip.scrollLeft;
 else{
  state.y=scroller.scrollTop;state.x=scroller.scrollLeft;
  if(mode==='map')lastMap=state.lastMap={x:state.x,y:state.y};
 }
 history.replaceState(state,'',pageLink(backgroundHash(),drawer.open&&!leaving));
}
function selectPage(page){
 if(page==='map'&&isSplit()){drawer.close();resetSplit()}
 hideMenu();hideValueInfo();
 for(const el of all('main'))el.inert=el.id!==page;
 const nav=$('#'+page+' nav');
 if(nav)nav.scrollLeft=0;
 document.body.classList.toggle('inside',page!=='map');
 if(page!=='journey')clearStrip();
 if(page!=='detail')clearCards();
}
function goMap(next='map',where=area,state={}){
 remember(true);
 const locationState={canBack:true,open:[...expanded],lastMap,choices,area:where,...(next==='map'?lastMap:{}),...state};
 history.pushState(locationState,'',pageLink('#'+next+(next==='flows'&&where==='trade'?'/trade':''),false));
 showMap(locationState,next);
}
function showMap({open=[0],x=0,y=0,area:region='channel'}={},next='map'){
 const switching=map.dataset.ready&&!map.inert&&mode!==next;
 active=null;pathId=null;issueFocus='';mode=next;area=region;
 selectPage('map');expanded=new Set(open);
 map.classList.toggle('issues',mode==='issues');map.classList.toggle('flows',mode==='flows');
 flowBoard.hidden=flowBoard.inert=mode!=='map';issueBoard.hidden=issueBoard.inert=mode!=='issues';
 subject.hidden=mode==='flows';
 scenario.hidden=scenario.inert=mode!=='flows';
 if(mode==='flows')buildScenario();
 viewButtons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode?b.dataset.mode===mode:b.dataset.area===area));
 $('#mode span').textContent=labels[mode][0];
 columns.replaceChildren(...labels[mode].map(name=>{
  const col=document.createElement('span');col.textContent=name;return col;
 }));
 scroller.setAttribute('aria-label','京豆 · '+labels[mode][0]);
 document.title=labels[mode][0]+' · '+siteTitle;
 layout();scroller.scrollLeft=x;scroller.scrollTop=y;syncColumns();
 if(switching&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  (mode==='issues'?issueBoard:mode==='map'?flowBoard:scenario).animate(
   [{opacity:.12,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:260,easing:'ease-out'});
 }
 map.dataset.ready='true';
}
function showPoint(id,push=false,restore=false,y=0,subtype=entryType(id),focus='',scene=null){
 const p=points[id];if(!p?.solid)return showMap();
 if(push)remember(true);
 sceneFilter=scene;active=p;pathId=null;issueFocus=focus;full=restore;selectPage('detail');
 subtypeFilter=subtype;
 history[push?'pushState':'replaceState']({canBack:push||!!history.state?.canBack,id,full,y,subtypeFilter,open:[...expanded],choices,area,lastMap},'',pageLink(pointURL(id,focus)));
 document.title=p.name+' · '+siteTitle;
 $('#parent').textContent=p.group;$('#phase').textContent=phaseName(p);
 $('#point span').textContent=p.name;
 const siblings=Object.values(points).filter(t=>t.g===p.g&&t.s===p.s&&t.solid);
 $('#point').disabled=$('#point img').hidden=siblings.length<2;
 $('#point').onclick=e=>popup(e.currentTarget,siblings.map(t=>[t.name,()=>showPoint(t.id,true,full),id===t.id?'checked':'']));
 renderFeed();feed.scrollTop=y;
}
for(const nav of all('main nav')){
 const back=action('',()=>{
  if(history.state?.canBack)history.back();
  else if(active)goMap('map',area,{open:[active.g],x:0,y:0});
  else if(pathId)$('#flowHome').click();
 },'back');
 back.title='返回上一页';back.setAttribute('aria-label',back.title);nav.prepend(back);
}
$('#root').onclick=()=>goMap();$('#parent').onclick=()=>goMap('map',area,{open:[active.g],x:0,y:0});
function restoreRoute(){
 all('dialog[open]').forEach(d=>d.close());const st=history.state||{};
 resetSplit();
 const [path,query]=location.hash.slice(1).split('?');
 const [page,original,focus='']=path.split('/'),id=canonicalPoint(original);
 choices=st.choices||{};lastMap=st.lastMap||{};area=st.area||'channel';
 expanded=new Set(st.open||[0]);
 if(restoreSharedProposal())return;
 if(page==='proposal'&&path.split('/').length===3&&showProposalPage(original,focus))return;
 if(page==='point'&&points[id]?.solid){
  const legacy=st.sourceFilter??st.rewardFilter;
  const filter=original!==id?null:legacy?st.subtypeFilter??entryType(legacy):st.subtypeFilter;
  const issue=Object.hasOwn(issues,focus)&&isAsset(focus)?focus:'';
  const incoming=new URLSearchParams(query).get('scene');
  const scope=incoming&&libraryRows(id).some(row=>row.point===id&&mainScene(row.scene)===mainScene(incoming))?incoming:null;
  showPoint(id,false,!!st.full,st.y||0,filter===undefined&&(issue||scope)?null:filter,issue,scope);
 }else if(page==='flow'&&Object.hasOwn(paths,original)){
  showFlow(original,pathIssues(original).includes(focus)?focus:'',false,st.x||0);
 }else showMap({...st,area:page==='flows'&&original==='trade'?'trade':area},Object.hasOwn(labels,page)?page:'map');
}
window.onpopstate=restoreRoute;
history.scrollRestoration='manual';
window.onpagehide=()=>remember();
function clearCards(){cards.replaceChildren()}
function fillPhoto(button,item){
 const image=new Image();
 image.alt=item.scene;image.loading='lazy';image.decoding='async';
 image.src=full?item.src:item.focus;
 image.onerror=()=>{if(image.isConnected)button.textContent='图片未加载，点击查看全貌'};
 button.replaceChildren(image);
}
function updateMode(){
 cards.classList.toggle('full',full);$('#switch span').textContent=full?'聚焦当前模块':'展示页面全貌';
}
// 所有触点共用一行细分类型筛选。null 表示全部，空字符串表示未分类。
function scopedRows(){
 const rows=libraryRows(active.id);
 return sceneFilter?rows.filter(row=>mainScene(row.scene)===mainScene(sceneFilter)&&row.point===active.id):rows;
}
function feedItems(rows=scopedRows()){
 const selected=subtypeFilter===null?rows:rows.filter(row=>subtypeOf(row)===subtypeFilter);
 return groupByScene(selected);
}
function renderFilters(){
 const bar=$('#subtypeFilters'),rows=scopedRows();
 const scope=$('#scope');
 scope.hidden=!sceneFilter;
 if(sceneFilter)scope.textContent=sceneFilter+' · '+rows.length+' 张　×';
 scope.onclick=()=>{sceneFilter=null;subtypeFilter=null;feed.scrollTop=0;renderFeed();remember()};
 const counts=countSubtypes(rows);
 const show=counts.size-Number(counts.has(''))>=2;
 if(subtypeFilter!==null&&(!show||!counts.has(subtypeFilter))){
  subtypeFilter=show?entryType(active.id):null;remember();
 }
 bar.replaceChildren();
 bar.hidden=!show;
 if(!show)return feedItems(rows);
 const options=[[null,'全部',rows.length]];
 for(const [type,count] of counts){
  if(type)options.push([type,['全部','未分类'].includes(type)?'「'+type+'」':type,count]);
 }
 if(counts.has(''))options.push(['','未分类',counts.get('')]);
 for(const [key,label,count] of options){
  const btn=document.createElement('button'),name=document.createElement('span'),total=document.createElement('b');
  btn.setAttribute('aria-pressed',key===subtypeFilter);
  name.textContent=label;name.title=label;total.textContent=count;
  btn.append(name,total);
  btn.onclick=()=>{
   if(key===subtypeFilter)return;
   subtypeFilter=key;
   renderFeed();feed.scrollTop=0;remember();
  };
  bar.append(btn);
 }
 return feedItems(rows);
}
function renderFeed(){
 clearCards();updateMode();
 const list=renderFilters();
 const links=$('#assetLinks');links.replaceChildren();
 for(const code of Object.keys(issues).filter(isAsset)){
  const key=assetPoint(active.id);
  if(assetBranches(code).includes(key)){
   const link=badgeAction(code,key,true);
   if(issueFocus&&code!==issueFocus)link.classList.add('secondary');
   links.append(link);
  }
 }
 $('#switch').hidden=!list.length;$('#empty').hidden=!!list.length;
 for(const item of list){
  const tile=document.createElement('article');tile.className='tile';
  tile.innerHTML='<button class="photo"></button><span class="tag"></span><button class="more" aria-haspopup="menu">•••</button>';
  const [photo,tag,more]=tile.children;photo.record=item;

  photo.setAttribute('aria-label',item.scene+' · 触点详情');tag.textContent=item.scene;tag.title=item.scene;
  more.setAttribute('aria-label','管理'+item.scene);photo.onclick=()=>inspectStyle(item);
  more.onclick=()=>popup(more,[
   ['查看原图',()=>view(item)],['删除样式',null,'danger']
  ],{right:true});
  cards.append(tile);fillPhoto(photo,item);
 }

 cards.insertAdjacentHTML('beforeend','<button class="tile add" aria-disabled="true" aria-label="新增样式"><img alt="" src="assets/map/1-imgRound2.svg"></button>');
}
$('#switch').onclick=()=>{
 full=!full;updateMode();remember();
 all('.photo').forEach(button=>fillPhoto(button,button.record));
};
const viewer=$('#lightbox'),zoomArea=$('.zoom'),zoomImage=$('.zoom img');
let sequence=[],cursor=-1,previewRevision=0;
function view(item,rows=feedItems()){
 sequence=rows;
 const start=sequence.findIndex(row=>row.id===item.id);
 if(start<0)return;
 zoomArea.classList.remove('large');$('#actual').textContent='实际大小';
 $('#pager').hidden=sequence.length<2;
 viewer.showModal();
 showPreview(start);
}
function positionImage(){
 const item=sequence[cursor],big=zoomArea.classList.contains('large');
 if(!item)return;
 zoomArea.scrollTop=big?zoomImage.height*item.crop[1]-40:0;
 zoomArea.scrollLeft=big?zoomImage.width*item.crop[0]-40:0;
}
async function showPreview(index){
 if(index<0||index>=sequence.length)return;
 const revision=++previewRevision,item=sequence[index];
 cursor=index;
 $('#previous').disabled=index===0;$('#next').disabled=index===sequence.length-1;
 $('#position').textContent=(index+1)+' / '+sequence.length;
 const caption=[item.scene,subtypeOf(item)].filter(Boolean).join(' · ');
 $('#lightbox h2').textContent=caption;$('#lightbox h2').title=caption;
 const note=$('#note');
 note.hidden=!item.issue;note.textContent=item.issue?'问题标注 · '+item.issue:'';
 zoomImage.removeAttribute('src');
 zoomImage.alt=caption;
 try{
  const probe=new Image();probe.src=item.src;await probe.decode();
  if(revision!==previewRevision||!viewer.open)return;
  zoomImage.src=item.src;
  requestAnimationFrame(()=>{if(revision===previewRevision)positionImage()});
 }catch(e){
  if(revision===previewRevision&&viewer.open){viewer.close();toast('图片加载失败，请重试')}
 }
}
$('#previous').onclick=()=>showPreview(cursor-1);
$('#next').onclick=()=>showPreview(cursor+1);
document.addEventListener('keydown',event=>{
 if(!viewer.open||event.altKey||event.ctrlKey||event.metaKey||!['ArrowLeft','ArrowRight'].includes(event.key))return;
 event.preventDefault();showPreview(cursor+(event.key==='ArrowLeft'?-1:1));
});
zoomImage.onclick=$('#actual').onclick=()=>{
 const big=zoomArea.classList.toggle('large');
 $('#actual').textContent=big?'适应窗口':'实际大小';
 requestAnimationFrame(positionImage);
};
viewer.onclose=()=>{
 previewRevision++;sequence=[];cursor=-1;
 zoomImage.removeAttribute('src');
};

// 只展示已经公开的脱敏截图与元数据，编辑入口无写入处理器。
function inspectStyle(item,node){
 const modal=$('#editor'),p=points[item.point];
 $('#editTitle').textContent=p.name;
 $('#editCode').textContent=phaseCode(p);
 $('#scene').textContent=$('#preview small').textContent=item.scene;
 $('#subtype').textContent=subtypeOf(item)||'细分类型（选填）';
 $('#source').src=item.src;$('#preview img').src=item.focus;
 const [x,y,w,h]=item.crop;
 Object.assign($('#selection').style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'});
 const list=$('#linked');list.replaceChildren();
 const codes=node?codesFor(node,item):[...new Set([...assetCodes(item),...Object.values(paths).flatMap(path=>path.nodes.filter(n=>matchesScene(n,item)).flatMap(n=>codesFor(n,item)))])];
 if(codes.length)list.innerHTML='<h3>已关联问题</h3>';
 for(const code of codes){
  const block=document.createElement('div');block.className='linkedRow';
  block.innerHTML=badge(code)+'<button aria-disabled="true">编辑</button><button aria-disabled="true">移除</button>';
  const desc=document.createElement('p');desc.textContent=issues[code][2];block.append(desc);list.append(block);
 }
 modal.showModal();modal.scrollTop=0;
}
const permission=$('#permission');
let hintTarget,hintTimeout;
function hideHint(){permission.hidden=true;hintTarget=null;clearTimeout(hintTimeout)}
function permissionHint(target){
 hideHint();hintTarget=target;
 (target.closest('dialog')||document.body).append(permission);
 permission.hidden=false;
 const rect=target.getBoundingClientRect(),width=permission.offsetWidth,height=permission.offsetHeight;
 permission.style.left=Math.max(6,Math.min(innerWidth-width-6,rect.left+(rect.width-width)/2))+'px';
 permission.style.top=Math.max(6,rect.top>height+12?rect.top-height-6:Math.min(rect.bottom+6,innerHeight-height-6))+'px';
}
for(const event of ['pointerover','focusin','click'])document.addEventListener(event,e=>{
 const target=e.target.closest('[aria-disabled=true]');
 if(!target)return;
 permissionHint(target);
 if(event==='click'){e.preventDefault();e.stopPropagation();hintTimeout=setTimeout(hideHint,1800)}
},true);
for(const event of ['pointerout','focusout'])document.addEventListener(event,e=>{
 if(hintTarget?.contains(e.target)&&!hintTarget.contains(e.relatedTarget))hideHint();
});
for(const event of ['scroll','close','resize'])window.addEventListener(event,hideHint,true);
