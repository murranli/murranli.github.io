'use strict';
// 触点编号持久化在本地和备份中，用于确定样式所属的功能。
const groups = [
  ['促活','签到领豆',[
    ['引导签到','主动访问','消息通知','桌面小组件'],
    ['签到','签到组件'],['完成反馈','获豆弹窗','获豆动效']]],
  ['引流','做任务得豆',[
    ['选择任务','提示挂件','固定模块','任务列表','单一任务'],
    ['执行任务','任务场域'],['完成反馈','获豆弹窗']]],
  ['促活','评价得豆',[
    ['选择评价','评价列表'],['进行评价','编辑评价'],['完成反馈','评价完成','获豆弹窗']]],
  ['促转','用豆抵扣',[
    ['选择抵扣商品','商品抵扣'],['加购结算','购物车','结算页'],['抵扣完成','支付完成'],
    ['选择抵扣额度','游戏代币'],['抵扣完成','等待开奖'],['游戏开奖','开奖结果']]]
];
// 序号是持久化键，移除签到下的支付完成后不可复用它的编号。
// 结算页沿用扣减明细的编号，游戏代币移至第二条流程后仍使用原编号。
const stagePointIds={'0-0':['0-0-0','0-0-2','0-0-3'],'1-0':['1-0-0','1-0-3','1-0-1','1-0-2'],
 '3-1':['3-1-1','3-1-0'],'3-3':['3-0-1']};
const pointId=(g,s,i)=>stagePointIds[g+'-'+s]?.[i]??[g,s,i].join('-');
const canonicalPoint=id=>id==='0-0-1'?'3-2-0':id;
// 键决定哪些入口共享样式库，名称只用于兼容旧版备份。
const sharedLibraries=[
 {'1-2-0':'做任务得豆','0-2-0':'签到得豆'}
];
const sharedFor=id=>sharedLibraries.find(group=>Object.hasOwn(group,id));
function libraryRows(id){
 const group=sharedFor(id);
 return library.items.filter(row=>group?Object.hasOwn(group,row.point):row.point===id);
}
function mainScene(name){
 return name.normalize('NFKC').split('/',1)[0].trim().toLowerCase();
}
const subtypeOf=row=>row.subtype?.trim()||'';
function countSubtypes(rows){
 const counts=new Map();
 for(const row of rows){
  const name=subtypeOf(row);
  counts.set(name,(counts.get(name)||0)+1);
 }
 return counts;
}
// 保留主场域、完整路径各自首次出现的顺序，同一路径内保持录入顺序。
function groupByScene(rows){
 const groupsByScene=new Map();
 for(const row of rows){
  const main=mainScene(row.scene);
  const path=row.scene.normalize('NFKC').toLowerCase().split('/').map(s=>s.trim()).join('/');
  if(!groupsByScene.has(main))groupsByScene.set(main,new Map());
  const paths=groupsByScene.get(main);
  if(!paths.has(path))paths.set(path,[]);
  paths.get(path).push(row);
 }
 return Array.from(groupsByScene.values(),paths=>[...paths.values()]).flat(2);
}
// 场域按功能去重。类型和样式数按触点编号分别统计，共享库也保留原归属。
function summarizeItems(rows){
 const byGroup=groups.map(()=>new Map());
 const byPoint=new Map(Object.keys(points).map(id=>[id,{total:0,types:new Set()}]));
 for(const row of rows){
  const scenes=byGroup[points[row.point].g],point=byPoint.get(row.point);
  point.total++;
  const key=mainScene(row.scene);
  if(key&&!scenes.has(key))scenes.set(key,row.scene.split(/[/／]/,1)[0].trim());
  const type=subtypeOf(row);
  if(type)point.types.add(type);
 }
 return {byPoint,byGroup};
}
const points = {};
groups.forEach(([,group,stages],g)=>stages.forEach(([stage,...names],s)=>
  names.forEach((name,i)=>{
    const id=pointId(g,s,i);
    points[id]={group,stage,g,s,name,id,solid:id!=='0-2-1'};
  })));
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
