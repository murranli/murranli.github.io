'use strict';
const normalize=s=>s.normalize('NFKC').toLowerCase().trim();
const officialOrder=Object.values(points);
function buildReport(records){
 const fields=new Map();
 for(const row of records){
  if(typeof row?.scene!=='string'||!Object.hasOwn(points,canonicalPoint(row.point)))throw Error('无法识别部分场域或触点。');
  const id=canonicalPoint(row.point);
  const key=mainScene(row.scene),name=row.scene.split(/[/／]/,1)[0].trim()||'未命名场域';
  if(!fields.has(key))fields.set(key,{name,ids:new Set(),total:0});
  const field=fields.get(key);
  field.ids.add(id);field.total++;
 }
 return Array.from(fields.values(),field=>{
  const parts=groups.map(([,group],g)=>({
   group,nodes:officialOrder.filter(p=>p.g===g&&field.ids.has(p.id))
  })).filter(part=>part.nodes.length);
  return {...field,parts};
 }).sort((a,b)=>b.ids.size-a.ids.size||b.total-a.total||a.name.localeCompare(b.name,'zh-CN'));
}
function lineText(part){return part.group+'（'+part.nodes.map(p=>p.name).join('、')+'）'}
function node(tag,cls,text){
 const element=document.createElement(tag);
 if(cls)element.className=cls;
 if(text!==undefined)element.textContent=text;
 return element;
}
const report=buildReport(library.items);let visible=[];
const search=$('#search');
function render(){
 const query=normalize(search.value);
 visible=report.filter(field=>normalize([field.name,...field.parts.map(lineText)].join(' ')).includes(query));
 const total=visible.reduce((n,f)=>n+f.total,0);
 const unique=new Set(visible.flatMap(field=>[...field.ids])).size;
 const stats=$('.stats');stats.replaceChildren();
 for(const [number,title] of [[visible.length,'个场域'],[unique,'个不同触点'],[total,'张样式']]){
  const item=node('span');item.append(node('strong','',number),title);stats.append(item);
 }
 const list=$('ol');list.replaceChildren();
 visible.forEach((field,index)=>{
  const row=node('li','row'),title=node('div','field'),items=node('div','items');
  title.append(node('span','num',String(index+1).padStart(2,'0')),field.name);
  for(const part of field.parts){
   const group=node('div','group'),children=node('span');
   part.nodes.forEach((p,i)=>{
    if(i)children.append('、');
    if(!p.solid){children.append(p.name);return}
    const link=node('a','',p.name);
    link.title=[p.group,p.stage,p.name].join(' / ');link.href='./index.html#point/'+p.id+'?scene='+encodeURIComponent(field.name);
    children.append(link);
   });
   group.append(node('b','',part.group),children);items.append(group);
  }
  row.append(title,items);
  for(const [value,unit] of [[field.ids.size,'触点'],[field.total,'样式']]){
   const cell=node('span','value',value);cell.append(node('small','',unit));row.append(cell);
  }
  list.append(row);
 });

 $('#none').hidden=!!visible.length;
 $('#none').textContent=report.length?'暂无匹配的场域':'当前素材库暂无样式';
 $('#report').hidden=false;
}
$('#source').textContent=library.date+' · 点击触点，查看该场域的样式';
search.oninput=render;
render();
