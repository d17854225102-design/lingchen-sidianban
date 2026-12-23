'use strict';

const $=id=>document.getElementById(id), clone=o=>JSON.parse(JSON.stringify(o));
const icons={
 folder:'M3 6V4h7l2 3h9v13H3z',import:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',config:'M4 7h3m4 0h9M4 17h9m4 0h3M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',shot:'M2 19Q10 -4 20 12M16 11l4 1 1-5M14 16h8M16 17l1 4h3l1-4',
 move:'M5 3l14 10-7 1-3 7z',run:'M3 20Q4 5 20 5 M14 1l7 4-5 6',dribble:'M3 19q-1-6 4-5t4-5 4-5h6m-5-3 5 3-3 5',pass:'M3 18l3-2m3-2 3-2m3-2 6-4m-7-1 7 1-2 7',screen:'M4 20 17 7 M12 2l10 10',pen:'M3 19q3-18 7-14t-3 12 6-5 1 6 7-8',eraser:'M3 14 14 3q1-1 2 0l5 5q1 1 0 2L10 21H8l-5-5q-1-1 0-2ZM7 10l8 8M9 21h12',
 plus:'M5 12h14M12 5v14',download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',undo:'M3 10h11q7 0 7 8M8 5l-5 5 5 5',redo:'M21 10h-11q-7 0-7 8M16 5l5 5-5 5',clear:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 edit:'M4 16 16 4q1-1 2 0l2 2q1 1 0 2L8 20l-5 1zM14 6l4 4',info:'M12 11v6m0-10v.3M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0',check:'M3 12l6 6L21 6',play:'M6 4v16l14-8z',pause:'M6 5h4v14H6zM15 5h4v14h-4z'
};
const icon=k=>'<svg class="icon" viewBox="0 0 24 24" fill="'+(['play','pause'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)));
const tools={
 move:['摆位','拖动球员调整站位，轻点蓝方球员交接球权。'],
 run:['跑位','从球员拖到目标点。途中拐弯可以画出弧线。'],
 dribble:['运球','从持球人拖到目标点，播放时球会跟随他移动。'],
 pass:['传球','从持球人拖向蓝方队友，球会在本步后半段传出。'],
 shot:['投篮','点持球人画出投篮路线，播放时篮球会飞向篮筐。'],
 screen:['掩护','从掩护人拖到挡人位置，短横线表示停稳掩护。'],
 pen:['画笔','在场上圈出需要强调的区域，标记只留在当前步骤。'],
 eraser:['擦除','点选箭头、传球线或手绘标记即可擦除。']
};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const quad=(a,c,b,t)=>mix(mix(a,c,t),mix(c,b,t),t),pt=a=>a.map(n=>+n.toFixed(1)).join(',');
function step(name,note='',moves={},pass=null,duration=2){return {name,note,moves,pass,duration,marks:[]}}
const move=(end,curve=null,kind='run',delay=0)=>({end,curve,kind,delay});
function sample(pop){
 const start={A1:[430,565],A2:[93,120],A3:[767,120],A4:[141,395],A5:[604,300],D1:[424,475],D2:[184,170],D3:[681,176],D4:[219,351],D5:[561,217]};
 const steps=[
 step('上提掩护','5 号到红 1 号右侧站稳。1 号等掩护落定，再贴着队友的外侧启动。',{A5:move([493,464],[545,338],'screen'),D5:move([531,302])}),
 step('借掩护突破',pop?'1 号向右突破，吸引红 5 号跟出。5 号向左外弹，退到三分线外接应。':'1 号贴着掩护向右突破。等红 5 号上前防球，5 号转身顺下，举手要球。',{
 A1:move([664,370],[646,559],'dribble'),A5:pop?move([304,543],[401,391],'run',.46):move([384,221],[392,382],'run',.46),
 D5:move([630,301],[601,260]),D1:move([602,478],[467,564],'run',.17)
 },null,2.5),
 step(pop?'回传外线':'顺下接球',pop?'红 5 号留在持球人面前。1 号回传外线，5 号接球后观察扑防。':'1 号吸引防守后把球送到顺下的 5 号手里。两个底角保持空间，给篮下留出通道。',{},'A5',1.5)];
 return {label:pop?'外弹':'顺下',start,owner:'A1',steps};
}
const demo=()=>({name:'高位挡拆',plans:[sample(false),sample(true)],plan:0,index:1});
function blank(n,title){
 const p=sample(false);p.steps=[step('初始站位')];p.label='主方案';
 if(n===3)for(const key of ['A4','D4','A5','D5'])delete p.start[key];
 if(n===0){
  for(const k of Object.keys(p.start)){
   const [x,y]=p.start[k];p.start[k]=[430+(680-y)*.59,352+(x-430)*.59];
  }
 }
 return {name:title,full:n===0,plans:[p,{...clone(p),label:'备选'}],plan:0,index:0};
}
// Each board keeps a separate local key. Opening a template never overwrites a saved play.
const prefix='lingchen.board.v1.',activeKey='lingchen.lastBoard';
const newId=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
let doc,historyStack=[],redos=[],tool='move',drag=null,playing=false,rate=1,clock=0,frameId,stamp,preview=false,timer;
let dirty=false,libraryMode='',renderedField='';
const memory=new Map();
function read(id){
 if(!id||!/^[a-z0-9-]+$/.test(id))return;
 if(memory.has(id))return clone(memory.get(id));
 try{
  const data=JSON.parse(localStorage.getItem(prefix+id));
  if(data?.id===id&&data.plans?.length===2&&data.plans.every(p=>p.steps?.length))return data;
 }catch{}
}
function localBoards(){
 const ids=new Set(memory.keys());
 try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith(prefix))ids.add(k.slice(prefix.length))}}catch{}
 return [...ids].map(read).filter(Boolean).sort((a,b)=>b.modified-a.modified);
}
function savedLabel(warn){
 $('saved').classList.toggle('warning',warn);
 $('saved').innerHTML=warn?'本次修改未存入浏览器':icon('check')+'已保存在本机';
}
function save(){
 const id=doc.id;
 if(dirty||!doc.modified)doc.modified=Date.now();
 dirty=false;
 try{
  localStorage.setItem(prefix+id,JSON.stringify(doc));
  localStorage.setItem(activeKey,id);
  memory.delete(id);savedLabel(false);
 }catch{
  const first=!memory.has(id);
  memory.set(id,clone(doc));savedLabel(true);
  if(first)notify('浏览器存储不足或已禁用，关闭前请导出战术图。');
 }
 $('undo').disabled=!historyStack.length;$('redo').disabled=!redos.length;
}
function activate(data){
 doc=data;doc.id||=newId();historyStack=[];redos=[];tool='move';
 history.replaceState(null,'','#board/'+doc.id);
 refresh();
}
function fromLesson(id){
 const lesson=boardLessons[id];
 if(id==='T09')return {...demo(),source:id};
 const a=clone(lesson.main),b=clone(lesson.alt||lesson.main);
 if(!lesson.alt)b.label='我的改法';
 return {name:lesson.name,source:id,full:lesson.full,plans:[a,b],plan:0,index:0};
}
function fromScene(id,payload){
 const data=fromLesson(id);
 const [owner,...rows]=JSON.parse(decodeURIComponent(payload));
 const keys=Object.keys(data.plans[0].start);
 if(!keys.includes(owner)||owner[0]!=='A'||rows.length!==keys.length)throw Error();
 const pos={};
 for(const [key,x,y] of rows){
  if(!keys.includes(key)||pos[key]||!Number.isFinite(x)||!Number.isFinite(y)||
      x<0||x>850||y<0||y>(data.full?1410:704))throw Error();
  const a=34+(x-30)*792/774,b=24+(y-36)*656/648;
  pos[key]=data.full?[430+(680-b)*.59,352+(a-430)*.59]:[a,b];
 }
 data.plans=[{label:'推演现场',start:pos,owner,steps:[step('当前站位','按带入时的球员位置继续画线。切到 B 方案可查看课堂原战术。')]},
  {...data.plans[0],label:'原战术'}];
 data.index=0;data.name+=' · 推演';return data;
}
function openRoute(){
 const [kind,id,payload]=location.hash.slice(1).split('/');
 let initial;
 try{
  if(kind==='scene'&&Object.hasOwn(boardLessons,id))initial=fromScene(id,payload);
  else if(Object.hasOwn(boardLessons,kind))initial=fromLesson(kind);
  else if(kind==='board')initial=read(id);
 }catch{}
 if(!initial){
  if(kind)notify('无法打开指定战术，已返回最近使用的战术板。');
  try{initial=read(localStorage.getItem(activeKey))}catch{}
 }
 activate(initial||demo());
}
function listBoards(){
 const filter=$('filter').value.trim().toLowerCase(),local=libraryMode==='library';
 const items=local?localBoards():Object.entries(boardLessons).map(([id,x])=>({id,name:x.name,group:x.group}));
 $('results').replaceChildren();
 for(const item of items){
  if(![item.name,item.group,item.id].join(' ').toLowerCase().includes(filter))continue;
  const row=document.createElement('div');row.className='item flex'+(doc.id===item.id?' here':'');
  const main=document.createElement('button');
  const detail=local?((item.id===doc.id?'正在编辑 · ':'')+new Date(item.modified).toLocaleString('zh-CN')):item.id+' · '+item.group;
  main.innerHTML='<strong>'+esc(item.name)+'</strong><small>'+esc(detail)+'</small>';
  main.onclick=()=>{
   $('picker').close();
   if(item.id===doc.id)return;
   activate(local?item:fromLesson(item.id));notify(local?'已打开战术':'已导入副本，可直接修改');
  };
  row.append(main);
  if(local){
   const duplicate=document.createElement('button');duplicate.textContent='复制';
   duplicate.onclick=()=>{const copy=clone(item);delete copy.id;delete copy.modified;copy.name=copy.name.slice(0,26)+' · 副本';$('picker').close();activate(copy)};
   row.append(duplicate);
   if(item.id!==doc.id){
    const del=document.createElement('button');del.className='delete';del.textContent='删除';
    del.onclick=()=>{
     if(!confirm('从本机删除「'+item.name+'」？删除后无法恢复。'))return;
     try{localStorage.removeItem(prefix+item.id)}catch{}
     memory.delete(item.id);listBoards();
    };
    row.append(del);
   }
  }else{
   const plus=document.createElement('button');plus.textContent='导入 ＋';plus.onclick=main.onclick;row.append(plus);
  }
  $('results').append(row);
 }
 if(!$('results').children.length)$('results').textContent='没有匹配的战术。';
}
function picker(mode){
 stop();libraryMode=mode;
 $('picker-title').textContent=mode==='library'?'我的战术':'从课堂导入';
 $('picker-note').textContent=mode==='library'?'草稿仅保存在当前浏览器。清除网站数据会移除草稿。':'80 个战术可选。每次导入都会创建一份可编辑的副本。';
 $('filter').value='';listBoards();$('picker').showModal();
}
$('filter').oninput=listBoards;
$('dismiss').onclick=()=>$('picker').close();
$('library').onclick=()=>picker('library');$('import').onclick=()=>picker('import');
$('variant').onclick=()=>{
 stop();$('labelA').value=doc.plans[0].label;$('labelB').value=doc.plans[1].label;
 $('replicate').textContent=doc.plan?'将 B 的步骤复制到 A':'将 A 的步骤复制到 B';$('variants').showModal();
};
$('dismissVariant').onclick=()=>$('variants').close();
$('replicate').onclick=()=>{
 if(!confirm('这会覆盖另一方案的站位和步骤，可用撤销恢复。'))return;
 mark();const i=1-doc.plan;doc.plans[i]={...clone(plan()),label:doc.plans[i].label};
 $('variants').close();refresh();notify('复制完成，可切换方案编辑');
};
$('settings').onsubmit=e=>{
 e.preventDefault();
 const labels=[$('labelA').value.trim(),$('labelB').value.trim()];
 if(labels.some(v=>!v))return;
 mark();labels.forEach((v,i)=>doc.plans[i].label=v);$('variants').close();refresh();
};
window.addEventListener('hashchange',openRoute);
window.addEventListener('beforeunload',e=>{if(memory.size){e.preventDefault();e.returnValue=''}});
const plan=()=>doc.plans[doc.plan],steps=()=>plan().steps,current=()=>steps()[doc.index];
const total=()=>steps().reduce((t,s)=>t+s.duration,0);
const offset=i=>steps().slice(0,i).reduce((t,s)=>t+s.duration,0);
function notify(msg){clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=msg;timer=setTimeout(()=>$('toast').hidden=true,2200)}
function mark(){dirty=true;historyStack.push(clone(doc));if(historyStack.length>60)historyStack.shift();redos=[]}
function undo(from,to){if(!from.length)return;to.push(doc);doc=from.pop();dirty=true;refresh()}
function stateAt(i){
 const p=clone(plan().start);let holder=plan().owner;
 for(const s of steps().slice(0,i)){
  if(s.holder)holder=s.holder;
  for(const [key,m] of Object.entries(s.moves))p[key]=m.end;
  holder=s.pass||holder;
 }
 return {p,holder:steps()[i]?.holder||holder};
}
let field,viewBox;
const halfCourt=`<defs>
<linearGradient id="maple" x2=".84" y2="1"><stop stop-color="#f8edd5"/><stop offset=".56" stop-color="#f6e6c7"/><stop offset="1" stop-color="#f2dfbf"/></linearGradient>
<pattern id="wood" width="128" height="348" patternUnits="userSpaceOnUse"><path fill="#fff" opacity=".17" d="M0 0H32V348H0ZM64 0H96V348H64Z"/><path stroke="#b99059" stroke-opacity=".19" stroke-width="1" fill="none" d="M0 0V348M32 0V348M64 0V348M96 0V348M0 120H32M32 294H64M64 49H96M96 203H128"/></pattern>
</defs>
<rect width="860" height="704" fill="url(#maple)"/><rect width="860" height="704" fill="url(#wood)"/>
<g stroke="#426c61" stroke-width="3.2" fill="none" stroke-linejoin="round" opacity=".88">
<path fill="#bbd1bc" fill-opacity=".61" d="M299 24H561V339H299Z"/>
<path d="M34 24H826V680H34Z M81 24V186A356 356 0 0 0 779 186V24 M335 339A95 95 0 0 0 525 339 M335 680A95 95 0 0 1 525 680"/>
<path stroke-dasharray="11 10" d="M335 339A95 95 0 1 1 525 339"/>
<path d="M363 106V121A67 67 0 0 0 497 121V106M289 111h10m-10 54h10m-10 52h10m-10 52h10m262-158h10m-10 54h10m-10 52h10m-10 52h10"/>
<path d="M378 86H482M430 86V99" stroke-width="6" stroke="#244b43"/>
<circle cx="430" cy="114" r="15" stroke="#df6827" stroke-width="6"/>
</g>
<g fill="#517164" opacity=".59" font-family="Arial,sans-serif" font-weight="700" text-anchor="middle"><text font-size="22" x="430" y="652" letter-spacing="3">04:30</text></g>`;
function mountCourt(){
 const outside=['T73','T74','T75','T76','T80'].includes(doc.source);
 const type=doc.full?'full':outside?'inbound':'half';
 if(renderedField===type)return;
 renderedField=type;
 field=halfCourt;viewBox=outside?'-44 -50 948 776':'0 0 860 704';
 if(doc.full){
  viewBox='-24 20 908 664';
  const defs=halfCourt.slice(0,halfCourt.indexOf('</defs>')+7);
  const lines=halfCourt.slice(defs.length,halfCourt.indexOf('<g fill="#517164"')).replaceAll('height="704"','height="680"');
  field=defs+'<rect x="-24" y="20" width="908" height="664" fill="#f8ecd4"/>'+
   '<g transform="translate(831.2 98.3) rotate(90) scale(.59)">'+lines+'</g>'+
   '<g transform="translate(28.8 605.7) rotate(-90) scale(.59)">'+lines+'</g>'+
   '<path d="M430 118V586" stroke="#426c61" stroke-width="2"/>'+
   '<text x="430" y="76" text-anchor="middle" font-size="23" fill="#47685b">进攻方向 →</text>';
 }
 $('court').setAttribute('viewBox',viewBox);
 $('court').classList.toggle('full',!!doc.full);
 $('court').innerHTML=field+'<g id="actors"></g>';
}
const rim=()=>doc.full?[763,352]:[430,114];
const blue='#155d9e',red='#b84337',orange='#bf5911';
function arrow(points,color,type,id,mini){
 const end=points.at(-1),d=points.at(-2),angle=Math.atan2(end[1]-d[1],end[0]-d[0])*180/Math.PI;
 const path='M'+points.map(pt).join(' L');
 const w=mini?9:doc.full?3.5:5,cap=type==='screen'?'M0 -19V19':'M-17 -10L0 0L-17 10';
 return '<g fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round" data-line="'+id+'"><path d="'+path+'" '+(type==='pass'?'stroke-dasharray="14 12"':'')+'/><path transform="translate('+pt(end)+')rotate('+angle+')" d="'+cap+'"/><path stroke="transparent" stroke-width="32" d="'+path+'"/></g>';
}
function pathOf(a,m,t){
 if(m.track){
  const path=m.track,n=path.length-1,f=t*n,i=Math.min(n-1,Math.floor(f));
  const p=mix(path[i],path[i+1],f-i);
  // Preserve filmed paths while allowing either endpoint to be edited.
  return p.map((x,k)=>x+(1-t)*(a[k]-path[0][k])+t*(m.end[k]-path[n][k]));
 }
 const u=clamp((t-(m.delay||0))/(1-(m.delay||0)));
 return quad(a,m.curve||mix(a,m.end,.5),m.end,u);
}
function route(a,m,key,mini){
 const length=dist(a,m.end);if(length<10&&!m.track?.some(p=>dist(p,a)>22))return '';
 const points=[],n=mini?12:48;
 const motion={...m,delay:0};
 for(let i=0;i<=n;i++){
  const t=i/n,p=pathOf(a,motion,t);
  if(m.kind==='dribble'){
   const q=pathOf(a,motion,Math.min(1,t+.01));
   if(i<n&&dist(q,p)<.01)continue;
   const r=Math.atan2(q[1]-p[1],q[0]-p[0]),v=5.7*Math.sin(t*2*Math.PI*Math.max(2,Math.round(length/39)));
   p[0]-=Math.sin(r)*v;p[1]+=Math.cos(r)*v;
  }
  points.push(p);
 }
 if(points.length<2)return '';
 while(points.length>2&&dist(points.at(-1),points.at(-2))<2)points.splice(-2,1);
 return arrow(points,key[0]==='D'?red:blue,m.kind,key,mini);
}
function token(k,v,mini){
 const attack=k[0]==='A',fill=attack?blue:red,r=mini?(doc.full?21:32):(doc.full?17:26);
 return '<g data-key="'+k+'" transform="translate('+pt(v)+')"><circle r="'+(r+3)+'" cy="2.5" fill="#392108" opacity=".15"/><circle class="token" r="'+r+'" fill="'+fill+'" stroke="#fffdf5" stroke-width="3.5"/>'+(mini?'':'<text y="8.4" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" fill="white" font-size="'+(doc.full?(attack?18:16):(attack?25:22))+'">'+(attack?'':'×')+k[1]+'</text>')+'</g>';
}
const hand=p=>doc.full?[p[0]+19,p[1]+12]:[p[0]+31*Math.cos(Math.PI*clamp((p[0]-460)/240)),p[1]+17+16*Math.sin(Math.PI*clamp((p[0]-460)/240))];
function ball(p,mini){
 return '<g transform="translate('+pt(p)+') rotate(-27) scale('+(mini?1.75:doc.full?.72:1)+')" fill="none" stroke="#673415" stroke-width="1.8"><circle r="13" fill="#ff9636" stroke="#fffcf4" stroke-width="4.8"/><circle r="13"/><path d="M0 -13V13M-13 0H13M-9 -9Q0 0 -9 9M9 -9Q0 0 9 9"/></g>';
}
function picture(i,t=0,mini=false){
 const {p,holder}=stateAt(i),s=steps()[i],pos=clone(p);
 let paths='',tokens='',paths2='';
 for(const [k,m] of Object.entries(s.moves)){
  paths+=route(p[k],m,k,mini);
  pos[k]=pathOf(p[k],m,t);
 }
 for(const [j,points] of s.marks.entries()){
  paths+='<g data-line="pen'+j+'" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M'+points.map(pt).join(' L')+'" stroke="#177965" stroke-width="6"/><path d="M'+points.map(pt).join(' L')+'" stroke="transparent" stroke-width="30"/></g>';
 }
 let b=hand(pos[holder]);
 if(s.shot||s.pass&&s.pass!==holder){
  const release=s.release??.44;
  const a=s.moves[holder]?pathOf(p[holder],s.moves[holder],release):p[holder];
  const d=s.shot?rim():s.moves[s.pass]?.end||p[s.pass];
  paths+=arrow([a,mix(d,a,Math.min(.45,(s.shot?18:doc.full?24:37)/Math.max(1,dist(a,d))))],orange,'pass','pass',mini);
  if(t>=release){
   const u=clamp((t-release)/Math.max(.01,1-release));
   b=mix(hand(a),s.shot?d:hand(d),u);b[1]-=(s.shot?48:12)*Math.sin(u*Math.PI);
  }
 }
 for(const [k,v] of Object.entries(pos))tokens+=token(k,v,mini);
 if(drag&&!mini)paths2=drag.preview||'';
 return '<g opacity="'+(t>0?.38:1)+'">'+paths+'</g>'+tokens+ball(b,mini)+paths2;
}
function board(t=0){
 $('actors').innerHTML=picture(doc.index,t);
 $('court').setAttribute('aria-label',doc.name+'，'+current().name+'。'+current().note);
}
function setTool(k){
 tool=k;$('court').classList.toggle('move',k==='move');
 for(const b of $('tools').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.tool===k);
 $('hint').innerHTML=icon('info')+(k==='move'&&doc.index?'拖动球员会同步上一步的终点，轻点蓝方球员交接球权。':tools[k][1]);
}
function showSteps(){
 $('steps').innerHTML=steps().map((s,i)=>'<button data-step="'+i+'" aria-pressed="'+(i===doc.index)+'"><svg aria-hidden="true" class="thumb" viewBox="'+viewBox+'">'+field.replaceAll('maple','maple'+i).replaceAll('wood','wood'+i)+picture(i,0,true)+'</svg><span><small><b>'+String(i+1).padStart(2,'0')+'</b>'+s.duration.toFixed(1)+' 秒</small><strong>'+esc(s.name)+'</strong></span></button>').join('');
 $('count').textContent=steps().length+' 步 · '+total().toFixed(1)+' 秒';
 select();
}
function select(){
 const active=$('steps').children[doc.index];
 for(const b of $('steps').children)b.setAttribute('aria-pressed',b===active);
 const list=$('steps'),r=active.getBoundingClientRect(),v=list.getBoundingClientRect();
 if(r.bottom>v.bottom)list.scrollTop+=r.bottom-v.bottom;
 if(r.top<v.top)list.scrollTop+=r.top-v.top;
 if(r.right>v.right)list.scrollLeft+=r.right-v.right;
 if(r.left<v.left)list.scrollLeft+=r.left-v.left;
 $('note').value=current().note;$('seconds').textContent=current().duration.toFixed(1)+' s';
 $('less').disabled=current().duration<=.5;$('more').disabled=current().duration>=8;
}
function refresh(){
 preview=false;stop();drag=null;clock=offset(doc.index);mountCourt();
 document.title=doc.name+' · 战术板 · 凌晨四点半';
 $('title').innerHTML=esc(doc.name)+icon('edit');
 $('plans').innerHTML=doc.plans.map((p,i)=>'<button data-plan="'+i+'" aria-pressed="'+(i===doc.plan)+'"><b>'+(i?'B':'A')+'</b>'+esc(p.label)+'</button>').join('');
 showSteps();board();progress();save();setTool(tool);
}
function progress(){
 $('progress').style.width=100*clock/total()+'%';$('seek').value=1000*clock/total();
 $('time').textContent=clock.toFixed(1)+' / '+total().toFixed(1)+'s';
}
function stop(){
 cancelAnimationFrame(frameId);playing=false;
 $('play').innerHTML='<span>'+icon('play')+'</span>'+(preview&&clock<total()?'继续播放':'从头播放');
}
function playhead(){
 preview=true;let i=0;
 while(i<steps().length-1&&clock>=offset(i+1))i++;
 if(doc.index!==i){doc.index=i;select()}
 board(clamp((clock-offset(i))/current().duration));progress();
}
function tick(ts){
 if(!playing)return;
 clock=clamp(clock+Math.max(0,ts-stamp)*rate/1000,0,total());stamp=ts;playhead();
 if(clock>=total()){stop();save()}else frameId=requestAnimationFrame(tick);
}
$('play').onclick=()=>{
 if(playing){stop();return}
 if(!preview||clock>=total())clock=0;
 playing=true;stamp=performance.now();playhead();
 $('play').innerHTML='<span>'+icon('pause')+'</span>暂停';
 frameId=requestAnimationFrame(tick);
};
$('seek').oninput=e=>{clock=total()*Number(e.target.value)/1000;playhead();stop()};
$('rate').onclick=()=>{rate=rate===1?.5:rate===.5?1.5:1;$('rate').textContent=rate+'×'};
$('plans').onclick=e=>{const b=e.target.closest('button');if(!b)return;doc.plan=Number(b.dataset.plan);doc.index=Math.min(doc.index,steps().length-1);refresh()};
$('steps').onclick=e=>{const b=e.target.closest('button');if(!b)return;doc.index=Number(b.dataset.step);refresh()};
$('tools').innerHTML=Object.entries(tools).map(([k,[label]])=>((k==='run'||k==='pen')?'<hr>':'')+'<button data-tool="'+k+'">'+icon(k)+label+'</button>').join('');
$('tools').onclick=e=>{const b=e.target.closest('button');if(!b)return;setTool(b.dataset.tool);if(preview)refresh()};
$('undo').onclick=()=>undo(historyStack,redos);$('redo').onclick=()=>undo(redos,historyStack);
$('clean').onclick=()=>{mark();const s=current();s.moves={};s.pass=null;s.shot=false;delete s.release;s.marks=[];refresh()};
$('add').onclick=()=>{mark();steps().splice(++doc.index,0,step('新步骤'));setTool('move');refresh()};
$('less').onclick=()=>{mark();current().duration-=.5;refresh()};
$('more').onclick=()=>{mark();current().duration+=.5;refresh()};
$('note').onfocus=()=>{if(preview)refresh();$('note').dataset.fresh='yes'};
$('note').oninput=()=>{if($('note').dataset.fresh){mark();delete $('note').dataset.fresh}dirty=true;current().note=$('note').value;save()};
let dialogMode='';
function openDialog(mode){
 stop();dialogMode=mode;
 $('question').textContent={new:'新建战术',title:'战术名称',step:'编辑步骤'}[mode];
 $('description').hidden=mode!=='new';
 $('description').textContent='当前战术已单独保留。可在「我的战术」中找回。';
 $('preset').hidden=mode!=='new';$('remove').hidden=mode!=='step'||steps().length===1;
 $('name').value=mode==='new'?'我的战术':mode==='title'?doc.name:current().name;
 $('dialog').showModal();$('name').select();
}
$('title').onclick=()=>openDialog('title');$('new').onclick=()=>openDialog('new');$('rename').onclick=()=>openDialog('step');
$('cancel').onclick=()=>$('dialog').close();
$('remove').onclick=()=>{mark();steps().splice(doc.index,1);doc.index=Math.min(doc.index,steps().length-1);$('dialog').close();refresh()};
$('form').onsubmit=e=>{
 e.preventDefault();const name=$('name').value.trim();if(!name)return;
 mark();
 if(dialogMode==='title')doc.name=name;
 if(dialogMode==='step')current().name=name;
 if(dialogMode==='new'){
  const next=$('preset').value==='demo'?demo():blank($('preset').value==='full'?0:+$('preset').value,name);
  if($('preset').value!=='demo'||name!=='我的战术')next.name=name;
  $('dialog').close();activate(next);return;
 }
 $('dialog').close();refresh();
};
function coordinate(e){
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform($('court').getScreenCTM().inverse());
 const v=$('court').viewBox.baseVal;
 return [clamp(p.x,v.x+26,v.x+v.width-26),clamp(p.y,v.y+28,v.y+v.height-28)];
}
function closest(p,k){
 const positions=stateAt(doc.index).p;
 const key=Object.keys(positions).filter(s=>!k||s.startsWith(k)).sort((a,b)=>dist(p,positions[a])-dist(p,positions[b]))[0];
 return dist(positions[key],p)<(doc.full?33:42)?key:null;
}
function lineMove(d,p){
 const mid=d.points[Math.floor(d.points.length/2)],m=mix(d.start,p,.5);
 const curve=dist(mid,m)>16&&d.points.length>=5?[2*mid[0]-m[0],2*mid[1]-m[1]]:null;
 return move(p,curve?curve.map((v,i)=>clamp(v,i?6:8,i?690:852)):null,tool);
}
$('court').onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 if(preview){refresh();notify('已回到本步起点，可以编辑');return}
 const point=coordinate(e),key=closest(point),{p,holder}=stateAt(doc.index);
 if(tool==='eraser'){
  const id=e.target.closest('[data-line]')?.dataset.line;
  if(!id){notify('请点在线路上');return}
  mark();if(id==='pass'){current().pass=null;current().shot=false;delete current().release}
  else if(id.startsWith('pen'))current().marks.splice(+id.slice(3),1);
  else delete current().moves[id];
  refresh();return;
 }
 if(!key&&tool!=='pen'){notify('请从球员身上开始拖动');return}
 if(['dribble','pass','shot'].includes(tool)&&key!==holder){notify('请从蓝 '+holder[1]+' 号持球人开始');return}
 if(tool==='shot'){mark();current().pass=null;current().shot=true;delete current().release;refresh();return}
 drag={key,start:tool==='pen'?point:p[key],points:[point],preview:''};
 $('court').setPointerCapture(e.pointerId);$('court').classList.add('active');
};
$('court').onpointermove=e=>{
 if(!drag||!e.isPrimary)return;
 const d=drag,p=coordinate(e);
 if(dist(d.points.at(-1),p)<3)return;
 d.points.push(p);
 if(tool==='move')d.preview='<g opacity=".8">'+token(d.key,p,false)+'</g>';
 else if(tool==='pen')d.preview='<path stroke="#177965" fill="none" stroke-width="6" stroke-linecap="round" d="M'+d.points.map(pt).join(' L')+'"/>';
 else if(tool==='pass')d.preview=arrow([d.start,p],orange,'pass','draft',false);
 else d.preview=route(d.start,lineMove(d,p),d.key,false);
 board();
};
$('court').onpointerup=e=>{
 if(!drag||!e.isPrimary)return;
 const d=drag,p=coordinate(e),k=d.key,s=current();
 drag=null;$('court').classList.remove('active');
 if(tool==='pen'){if(d.points.length>1){mark();s.marks.push(d.points)}}
 else if(tool==='move'){
  if(dist(p,d.points[0])<8){
   if(k.startsWith('A')){mark();s.holder=k;if(s.pass===k)s.pass=null}
  }else{
   mark();
   if(doc.index===0)plan().start[k]=p;
   else{
    const prior=steps()[doc.index-1].moves;
    prior[k]=prior[k]?{...prior[k],end:p}:move(p);
   }
  }
 }else if(tool==='pass'){
  const target=closest(p,'A');
  if(target&&target!==k){mark();s.pass=target;s.shot=false;delete s.release}else notify('请把球传给另一位蓝方队友');
 }else if(dist(p,d.start)>26){mark();s.moves[k]=lineMove(d,p)}
 refresh();
};
$('court').onpointercancel=()=>{drag=null;$('court').classList.remove('active');board()};
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
 else if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();$('play').click()}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
$('export').onclick=()=>{
 if(preview)refresh();
 const name=doc.name+' · '+plan().label+' · '+current().name;
 const svg='<svg width="1720" height="1560" viewBox="0 0 860 780" xmlns="http://www.w3.org/2000/svg"><rect width="860" height="780" fill="#113d35"/><text font-family="sans-serif" font-weight="bold" font-size="'+Math.min(24,Math.floor(784/Math.max(1,name.length)))+'" fill="white" x="34" y="48">'+esc(name)+'</text><svg y="76" width="860" height="704" viewBox="'+viewBox+'">'+field+picture(doc.index)+'</svg></svg>';
 const img=new Image(),src=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
 img.onload=()=>{
  const canvas=document.createElement('canvas');canvas.width=1720;canvas.height=1560;
  canvas.getContext('2d').drawImage(img,0,0);URL.revokeObjectURL(src);
  const link=document.createElement('a');link.download=name+'.png';link.href=canvas.toDataURL('image/png');link.click();notify('已导出当前步骤的战术图');
 };
 img.onerror=()=>{URL.revokeObjectURL(src);notify('导出失败，请重试')};img.src=src;
};
openRoute();
