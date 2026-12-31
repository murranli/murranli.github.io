'use strict';
// 编号表示流程阶段。素材的持久化键仍为原触点 ID，不能用阶段编号替换。
const phaseCodes=[
 ['A01','A02','S01'],['B01','B02','S01'],['C01','C02','C03'],
 ['D01','D02','D03','E01','E02','E03']
];
function phaseCode(p){return 'P-'+phaseCodes[p.g][p.s]}
function phaseName(p){return phaseCode(p)==='P-S01'?'获豆反馈':p.stage}
const baseIssues={
 IA01:['心智认知','视觉标识一致性','品牌标识：更新不同步，新旧标识混用，缺乏场景应用标准'],
 IP01:['心智认知','权益价值感知','获豆反馈：用户难以确认获豆数量或到账状态'],
 IP02:['心智认知','权益价值感知','用豆反馈：优惠节省感知弱'],
 IP03:['体验连贯','跨场域流程衔接','用豆流程断裂'],
 IP04:['体验连贯','跨场域流程衔接','获豆与用豆缺少双向引导，权益体验未形成闭环'],
 IA02:['能力复用','组件适配灵活性','同类需求衍生众多样式，维护成本极高，且扰乱心智统一']
};
const issues={...baseIssues};
const issueDirection=code=>issues[code][3]||(code.startsWith('IP')?'流程类':'资产类');
function syncIssues(){
 for(const key of Object.keys(issues))delete issues[key];
 Object.assign(issues,baseIssues,library.customIssues);
 $('#customLegend').hidden=!Object.keys(issues).some(code=>code.startsWith('IX'));
 buildIssues();
}
// 预览只配置画板中明确的节点和问题。场域匹配受触点原归属约束，避免两次获豆反馈混用。
function step(point,scene='京豆频道',codes=[],aliases=[]){return {point,scene,codes,aliases}}
const paths={
 earn:{name:'获豆流程',from:'京豆频道',nodes:[
  step('0-0-3'),step('0-1-0','京豆频道',['IA02']),step('0-2-0','京豆频道',['IA02']),
  step('1-0-3'),step('1-0-1'),step('1-1-0'),step('1-2-0','京豆频道',['IA02'])
 ]},
 product:{name:'用豆-抵扣商品流程',from:'京豆频道 → 交易流程',nodes:[
  step('3-0-0','京豆频道',['IP02','IP03']),step('3-1-1','购物车',[],['交易流程/购物车','购物车页']),
  step('3-1-0','结算页',[],['交易流程/结算页']),
  step('3-2-0','支付成功',['IP02'],['支付完成','支付成功页','交易流程/支付完成','交易流程/支付成功'])
 ]},
 game:{name:'用豆-游戏代币流程',from:'京豆频道',nodes:[step('3-0-1'),step('3-4-0'),step('3-5-0')]}
};
const assetPoint=id=>sharedFor(id)?'0-2-0':id;
const isAsset=code=>!code.startsWith('IP');
function pathIssues(path){
 const fromNodes=paths[path].nodes.flatMap(n=>[...n.codes,...localRows(n).flatMap(row=>Object.keys(row.assetIssues||{}))]);
 return [...new Set([...fromNodes.filter(c=>!isAsset(c)),...Object.keys(issues).filter(c=>!isAsset(c)&&library.proposals?.[c+'/'+path]?.length)])];
}
function matchesScene(node,row){
 const names=[node.scene,...node.aliases].map(s=>s.normalize('NFKC').toLowerCase());

 if(row.point!==node.point)return false;
 const path=row.scene.normalize('NFKC').toLowerCase().split('/').map(s=>s.trim()).join('/');
 return names.some(name=>path===name||path.startsWith(name+'/'));
}
function localRows(node){return library.items.filter(row=>matchesScene(node,row))}
// 示例关联只用于展示，不能回写为用户提报。固定到初次读取时的样式，切图后不继承。
const examples=new Map();
function indexExamples(){
 examples.clear();
 for(const path of Object.values(paths))for(const node of path.nodes){
  const first=localRows(node)[0];
  if(first&&node.codes.length)examples.set(node,first.id);
 }
}
function assetCodes(item){
 const codes=Object.keys(item.assetIssues||{}).filter(isAsset);
 if(paths.earn.nodes.some(n=>examples.get(n)===item.id)&&!codes.includes('IA02'))codes.push('IA02');
 return codes;
}
function codesFor(node,item){
 if(!item)return [];
 return [...new Set([...assetCodes(item),...Object.keys(item.assetIssues||{}),...node.codes.filter(c=>!isAsset(c)&&examples.get(node)===item.id)])];
}
function assetBranches(code){
 const branches=code==='IA02'?['0-1-0','0-2-0']:[];
 for(const item of library.items){
  const id=assetPoint(item.point);
  if(assetCodes(item).includes(code)&&!branches.includes(id))branches.push(id);
 }
 return branches;
}
const figure=(name,cls='')=>'<img class="'+cls+'" alt="" src="assets/map/'+name+'.svg">';
function badge(code,caption=false){
 return '<span class="badge">'+figure(isAsset(code)?(caption?'1-imgFrame':'3-imgRound2'):'3-imgRound3')+'P-'+code+(caption?' 设计提案':'')+'</span>';
}
function action(label,fn,cls=''){
 const el=document.createElement('button');el.type='button';el.className=cls;el.textContent=label;el.onclick=fn;return el;
}
function badgeAction(code,key,caption=false){
 const el=action('',()=>openProposal(code,key),'proposalButton');
 el.innerHTML=badge(code,caption);
 el.title=issues[code][2]+' · 查看设计提案';
 el.setAttribute('aria-label','P-'+code+' 设计提案');
 return el;
}
