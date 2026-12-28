'use strict';
const modes=$('#mapViews'),areas=$('#areas'),dictionary=$('#dictionary');
$('#mode').onclick=()=>{
 const open=modes.hidden;hideMenu();if(!open)return;
 modes.hidden=false;areas.hidden=mode!=='flows';$('#mode').setAttribute('aria-expanded','true');
};
for(const b of viewButtons){
 const showAreas=()=>areas.hidden=b.dataset.mode!=='flows'&&!b.dataset.area;
 b.onpointerenter=b.onfocus=showAreas;
 b.onclick=()=>{
  if(b.dataset.area)goMap('flows',b.dataset.area);
  else if(b.dataset.mode==='flows')goMap('flows','channel');
  else goMap(b.dataset.mode);
 };
}
const codesButton=$('#codes');
let helpTimer;
function help(){
 clearTimeout(helpTimer);hideMenu();dictionary.hidden=false;codesButton.setAttribute('aria-expanded','true');
 dictionary.style.right=Math.max(12,innerWidth-codesButton.getBoundingClientRect().right)+'px';
}
codesButton.onclick=()=>codesButton.dataset.pinned?hideMenu(): (help(),codesButton.dataset.pinned=1);
codesButton.onpointerenter=e=>{clearTimeout(helpTimer);if(e.pointerType==='mouse')help()};
dictionary.onpointerenter=()=>clearTimeout(helpTimer);
codesButton.onpointerleave=dictionary.onpointerleave=()=>helpTimer=setTimeout(()=>{
 if(!codesButton.dataset.pinned){dictionary.hidden=true;codesButton.setAttribute('aria-expanded','false')}
},180);

// 静态关系图的线与阶段均使用画板相对坐标，在外层与标题统一缩放。
function diagramImage(asset,x,y,flip=false){
 return '<img alt="" class="connector" style="left:'+x+'px;top:'+y+'px;'+(flip?'transform:scaleY(-1)':'')+'" src="assets/map/'+asset+'.svg">';
}
// 以目标和维度分组，新增同名维度只合并到所属目标下。
function buildIssues(){
 const tree=new Map();
 for(const [code,[goal,dim]] of Object.entries(issues)){
  if(!tree.has(goal))tree.set(goal,new Map());
  const group=tree.get(goal);
  if(!group.has(dim))group.set(dim,[]);
  group.get(dim).push(code);
 }
 issueBoard.replaceChildren();
 const heading=(cls,label,row)=>{
  const h=document.createElement(cls==='goal'?'h2':'h3');
  h.className=cls;h.textContent=label;h.style.gridRow=row;issueBoard.append(h);
 };
 let row=0;
 for(const [goal,group] of tree){
  heading('goal',goal,row+1);
  for(const [dim,codes] of group){
   heading('dimension',dim,row+1);
   for(const code of codes)addIssue(code,++row);
  }
 }
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('aria-hidden','true');svg.classList.add('issueWires');issueBoard.append(svg);
}
function drawIssueWires(){
 const svg=issueBoard.querySelector('svg');
 if(!svg||!issueBoard.offsetWidth)return;
 const mid=el=>el.offsetTop+el.offsetHeight/2;
 const lines=[];
 function connect(x,y,nodes){
  if(!nodes.length)return;
  const end=nodes[0].offsetLeft,bend=Math.round((end+x)/2);
  lines.push('M'+x+' '+y+'H'+bend+'V'+mid(nodes[0])+'V'+mid(nodes.at(-1)));
  for(const node of nodes)lines.push('M'+bend+' '+mid(node)+'H'+end);
 }
 const goals=all('#issueBoard .goal'),dims=all('#issueBoard .dimension'),cards=all('#issueBoard .issue');
 connect(subject.offsetLeft-issueBoard.offsetLeft+subject.offsetWidth,issueBoard.offsetHeight/2,goals);
 for(const [parents,children] of [[goals,dims],[dims,cards]]){
  parents.forEach((parent,i)=>connect(parent.offsetLeft+parent.offsetWidth,mid(parent),
   children.filter(child=>+child.style.gridRowStart>=+parent.style.gridRowStart&&
    (!parents[i+1]||+child.style.gridRowStart<+parents[i+1].style.gridRowStart))));
 }
 svg.setAttribute('width',issueBoard.offsetWidth);svg.setAttribute('height',issueBoard.offsetHeight);
 svg.innerHTML='<path d="'+lines.join('')+'" stroke="var(--border)" stroke-width="2" fill="none"/>'+
  [[166,issueBoard.offsetHeight/2],...[...goals,...dims].map(el=>[el.offsetLeft+el.offsetWidth,mid(el)])]
   .map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="var(--muted)"/>').join('');
}
function addIssue(code,row){
  const el=action('',e=>{
   clearTimeout(issueTimer);
   if(owner!==el)issueMenu(el,code,e.detail?e.clientX:undefined);
   if(!e.detail)menu.querySelector('button')?.focus({preventScroll:true});
  },'issue');el.style.gridRow=row;
  el.onpointerenter=e=>{
   if(e.pointerType!=='mouse')return;
   clearTimeout(issueTimer);
   if(owner===el)return;
   issueTimer=setTimeout(()=>issueMenu(el,code,e.clientX),120);
  };
  el.onpointerleave=leaveIssue;
  el.dataset.code=code;el.setAttribute('aria-haspopup','menu');
  el.innerHTML=badge(code);
  const label=document.createElement('span');
  label.textContent=(code.startsWith('IX')?issueDirection(code)+' · ':'')+issues[code][2];
  el.append(label);issueBoard.append(el);
}
// 容许指针跨过问题卡和浮层之间的小段间隙。
function leaveIssue(e){
 if(e.pointerType!=='mouse')return;
 clearTimeout(issueTimer);
 if(owner?.matches('.issue'))issueTimer=setTimeout(hideMenu,200);
}
menu.addEventListener('pointerenter',()=>clearTimeout(issueTimer));
menu.addEventListener('pointerleave',leaveIssue);
function issueMenu(target,code,anchorX){
 const options=isAsset(code)?assetBranches(code).map(id=>[points[id].name,()=>showPoint(id,true,false,0,null,code)]):
  Object.keys(paths).filter(id=>pathIssues(id).includes(code)).map(id=>[paths[id].name,()=>showFlow(id,code)]);
 // 没有图示依据的条目不把普通素材计为问题样式。
 if(!options.length){
  if(isAsset(code)||!['IP01','IP04'].includes(code))return popup(target,[],{note:'此问题暂未关联样式',anchorX});
  // 只给出相关流程作为讲解背景，没有确定落点时不添加问题标签。
  const context=code==='IP01'?['earn']:['earn','product'];
  return popup(target,context.map(id=>[paths[id].name,()=>showFlow(id)]),
   {note:'参考流程，尚未标注具体样式',anchorX});
 }
 popup(target,options,{anchorX});
}
function buildScenario(){
 const trade=area==='trade';
 scenario.classList.toggle('trade',trade);
 const wires=trade?[]:[['8-img1',163,24],['8-img1',163,97,true],['3-img10',156,93],
  ['8-imgFrame134',274,21],['8-imgVector116',317,170]];
 scenario.innerHTML='<div class="areaTitle"><strong>'+(trade?'交易流程':'京豆频道')+'</strong><span>JD App</span></div>'+
  (trade?'':'<div class="intent earn">获豆</div>')+'<div class="intent use">用豆</div>'+
  wires.map(args=>diagramImage(...args)).join('')+diagramImage('8-imgFrame134',274,167);
 for(const id of trade?['product']:Object.keys(paths)){
  const route=action('',()=>showFlow(id),'road '+id);
  route.setAttribute('aria-label',paths[id].name+' · 单向图示');
  const earn=id==='earn';
  const steps=earn?
   [['A01','引导签到',12,12],['A02','签到',199,12],['B01','选择任务',12,78],['B02','执行任务',199,78],['S01','获豆反馈',377,45]]:
   (id==='product'?['选择抵扣商品','加购结算','抵扣完成']:['选择抵扣额度','抵扣完成','游戏开奖'])
   .map((name,i)=>[(id==='product'?'D':'E')+'0'+(i+1),name,[12,199,362][i],12]);
  const joins=earn?[[107,132.5,24.5],[108,133,88],[112,292.5,24.5],[113,323.5,76,true],[114,20,58.5]]:
   [[109,164.5,24.5],[108,321,22]];
  route.innerHTML=joins.map(([n,x,y,f])=>diagramImage('8-imgVector'+n,x,y,f)).join('')+
   steps.map(([code,name,x,y])=>'<span class="miniStep" style="left:'+x+'px;top:'+y+'px"><b class="stageCode'+
   (['S01','D01'].includes(code)?' key':'')+'">P-'+code+'</b>'+name+'</span>').join('')+
   '<span class="single">单向图示</span>';
  scenario.append(route);
 }
}
function showFlow(id,focus='',push=true,x=0){
 if(push){
  remember();
  // 从问题树进入时定位示例图，浏览器后退仍回到此前选择。
  if(focus)paths[id].nodes.forEach((node,i)=>{
   const selected=localRows(node).find(row=>Object.hasOwn(row.assetIssues||{},focus));
   if(selected)choices[id+'-'+i]=selected.id;
   else if(node.codes.includes(focus)&&examples.has(node))choices[id+'-'+i]=examples.get(node);
  });
  history.pushState({canBack:true,open:[...expanded],choices,area,lastMap},'','#flow/'+id+(focus?'/'+focus:''));
 }
 active=null;pathId=id;issueFocus=focus;selectPage('journey');
 const path=paths[id];
 document.title=path.name+' · '+siteTitle;
 $('#flowTitle').textContent=path.name;
 const origin=$('#flowSource');
 if(path.from.includes(' → ')){
  const [from,to]=path.from.split(' → ');
  origin.replaceChildren(from);
  origin.insertAdjacentHTML('beforeend',figure('10-imgVector105'));
  origin.append(to);
 }else origin.textContent=path.from;
 $('#flowSource').onclick=e=>popup(e.currentTarget,Object.entries(paths).map(([key,p])=>
  [p.name,()=>showFlow(key),key===id?'checked':'']));
 $('#flowHome').onclick=()=>goMap('flows',id==='product'?area:'channel');
 renderStrip();strip.scrollLeft=x;
}
function clearStrip(){strip.replaceChildren()}
function chosen(node,index){
 const rows=localRows(node);
 return rows.find(r=>r.id===choices[pathId+'-'+index])||rows[0];
}
function choose(index,item){
 choices[pathId+'-'+index]=item.id;renderStrip();remember();
}
function fillImage(el,item){
 el.decoding='async';
 el.onerror=()=>{if(el.isConnected)el.alt='图片加载失败'};
 el.src=item.src;
}
function renderStrip(){
 const x=strip.scrollLeft;clearStrip();
 const nodes=paths[pathId].nodes,items=nodes.map(chosen).filter(Boolean);
 const links=$('#flowLinks');links.replaceChildren();
 for(const code of pathIssues(pathId)){
  const btn=badgeAction(code,pathId,true);
  if(issueFocus&&code!==issueFocus)btn.classList.add('secondary');
  links.append(btn);
 }
 nodes.forEach((node,index)=>{
  const point=points[node.point],item=chosen(node,index),rows=localRows(node);
  if(index){
   const wire=index===1?'117':pathId==='earn'&&index>=5?'120':'118';
   strip.insertAdjacentHTML('beforeend',figure('9-imgVector'+wire,'join'));
  }
  const card=document.createElement('article');card.className='flowCard';
  const head=action('',()=>pickStyle(head,index,node,item),'cardHead');
  head.innerHTML='<span class="stageCode">'+phaseCode(point)+'</span>'+point.name+'<img alt="" src="assets/1-1-img1.svg">';
  head.querySelector('img').className='angle';
  head.setAttribute('aria-label',point.name+' · 选择样式（'+rows.length+'）');head.setAttribute('aria-haspopup','menu');
  card.append(head);strip.append(card);
  const add=null;
  if(!item){
   const empty=action('',add,'emptyShot');
   empty.innerHTML=figure('1-imgRound2')+'新增样式';
   empty.setAttribute('aria-disabled','true');empty.setAttribute('aria-label','为'+point.name+'新增样式');card.append(empty);
   return;
  }
  const screen=action('',()=>inspectStyle(item,node),'screen');
  screen.title=item.scene+' · 触点详情';const img=new Image();img.alt=item.scene;screen.append(img);card.append(screen);
  fillImage(img,item);
  const foot=document.createElement('div');foot.className='cardFoot';
  for(const code of codesFor(node,item)){
   const b=badgeAction(code,isAsset(code)?assetPoint(node.point):pathId);
   if(issueFocus&&issueFocus!==code)b.classList.add('secondary');
   foot.append(b);
  }
  const more=action('',()=>popup(more,[
   ['查看原图',()=>view(item,items)],
   ['新增样式',add],['跨场域收录 · '+libraryRows(node.point).length,()=>showPoint(node.point,true,false,0,null)]
  ],{right:true}),'flowMore');
  more.innerHTML=figure('9-imgFrame');more.setAttribute('aria-label','管理'+point.name+'样式');
  foot.append(more);card.append(foot);
 });
 strip.scrollLeft=x;
}
function pickStyle(head,i,node,current){
 const p=points[node.point],rows=localRows(node);
 const opts=rows.map((row,j)=>['样式 '+(j+1)+(row.scene!==node.scene?' · '+row.scene:''),()=>choose(i,row),row===current?'checked':'']);
 opts.push(['＋ 新增样式',null]);
 opts.push(['跨场域收录  共'+libraryRows(node.point).length+'个',()=>showPoint(node.point,true,false,0,null),'allStyles']);
 popup(head,opts,{note:phaseCode(p)+'  '+phaseName(p)+'\n'+node.scene+'（共收录'+rows.length+'个样式）'});
}
strip.addEventListener('wheel',e=>{
 if(!e.ctrlKey&&!e.shiftKey&&Math.abs(e.deltaY)>Math.abs(e.deltaX)&&strip.scrollWidth>strip.clientWidth){
  e.preventDefault();strip.scrollLeft+=e.deltaY;
 }
},{passive:false});
buildMap();buildIssues();indexExamples();refreshMeta();restoreRoute();
