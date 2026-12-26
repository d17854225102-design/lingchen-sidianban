const Simulator=(()=>{
  'use strict';
  const E=PlayEngine, el=id=>document.getElementById('sim-'+id);
  let lesson,opts,edits,root,state,result,action,previous='',lastChoice='';
  let duration,clock,playing=false,rate=1,raf,stamp,drag,visible,view,prior=null;
  const blue='#145f9b',red='#b34235',ink='#183c39',paper='#fcf4e1',green='#096656';
  const names={shot:'投篮',drive:'突破',reset:'拉开重组',advance:'向前推进'};
  const name=k=>names[k]||'传给 '+k.slice(1)+' 号';
  const n=k=>k.slice(1);
  const pad=t=>String(Math.floor(t)).padStart(2,'0');
  const intro=5.6,branch=2.6;
  const court=()=>el('court'),ctx=()=>court().getContext('2d');
  const small=()=>matchMedia('(max-width:900px)').matches;
  function stop(){
    cancelAnimationFrame(raf);playing=false;
    if(lesson)labelControl();
  }
  function open(topic,video){
    stop();
    lesson=topic;
    el('title').textContent=topic.title;
    el('quiz').hidden=topic.id!=='T25';
    el('video').onclick=video;
    el('board').onclick=()=>{
      stop();
      const ended=result&&!result.next&&clock>=duration;
      const positions=ended?state.positions:visible.p;
      const owner=ended?state.owner:visible.held?.startsWith('A')?visible.held:state.owner;
      const snapshot=[owner,...Object.keys(positions).sort().map(k=>[k,...positions[k].map(Math.round)])];
      location.href='board.html#scene/'+lesson.id+'/'+encodeURIComponent(JSON.stringify(snapshot));
    };
    rate=1;el('rate').textContent='1×';
    el('reset').onclick=defaults;
    el('undo').onclick=()=>{remember();decision(root);showCourt()};
    el('play').onclick=()=>{
      if(playing){stop();return}
      if(clock>=duration)clock=0;
      run();
    };
    el('seek').oninput=()=>{clock=duration*(+el('seek').value/1000);stop();paint()};
    el('rate').onclick=()=>{rate=rate===1?.5:rate===.5?1.5:1;el('rate').textContent=rate+'×'};
    el('replay').onclick=()=>{remember();decision(root);clock=0;run();showCourt()};
    el('next').onclick=()=>{
      if(!result?.next)return;
      remember();decision(result.next,result);showCourt();
    };
    court().onpointerdown=pointerDown;
    court().onpointermove=pointerMove;
    court().onpointerup=pointerUp;
    court().onpointercancel=()=>{drag=null;paint()};
    defaults();
  }
  function defaults(){
    opts=[0,0,0];edits={};previous='';lastChoice='';drag=null;
    controls();rebuild();
  }
  function controls(){
    const fields=E.settings(lesson.id,window.openings[lesson.id]);
    el('options').replaceChildren();
    fields.forEach(([title,labels],i)=>{
      if(!labels.length)return;
      const box=document.createElement('fieldset');
      const legend=document.createElement('legend');
      legend.textContent=title;box.append(legend);
      const row=document.createElement('div');
      labels.forEach((label,j)=>{
        const btn=document.createElement('button');
        btn.textContent=label;btn.setAttribute('aria-pressed',opts[i]===j);
        btn.onclick=()=>{
          remember();opts[i]=j;
          for(const key of Object.keys(edits))if(key[0]===(i?'D':'A'))delete edits[key];
          [...row.children].forEach((b,k)=>b.setAttribute('aria-pressed',j===k));
          rebuild();
        };
        row.append(btn);
      });
      box.append(row);el('options').append(box);
    });
  }
  function rebuild(){
    root=E.opening(lesson.id,window.openings[lesson.id],opts,edits);
    decision(root);
  }
  function decision(snapshot,last=null){
    stop();state=snapshot;prior=last;result=null;action=null;
    duration=prior?branch:intro*(1-root.leadIn);clock=duration;actions();paint();
  }
  function actions(){
    el('ask').textContent='蓝 '+n(state.owner)+' 号'+(state.entry?'发界外球':'怎么打？');
    el('actions').replaceChildren();
    const choices=E.actions(state);
    for(const key of choices){
      const b=document.createElement('button');
      b.textContent=name(key);b.dataset.action=key;
      if(key[0]==='A')b.dataset.pass=key;
      b.setAttribute('aria-pressed',key===action);
      b.onclick=()=>choose(key);
      el('actions').append(b);
    }
    el('undo').hidden=!result&&!prior;
    el('tip').textContent=result?'可换个选择再试，或回到决策点':prior?'点击蓝方队友继续传球':'决策点可拖动球员，点蓝方传球';
    el('previous').textContent=previous;
  }
  function remember(){
    if(result&&clock>=duration)previous='上次推演 · '+lastChoice+' → '+result.title;
  }
  function choose(key){
    remember();stop();
    action=key;result=E.resolve(state,key);
    lastChoice=E.settings(lesson.id,window.openings[lesson.id]).map(([,labels],i)=>labels[opts[i]])
      .filter(Boolean).concat('蓝 '+n(state.owner)+' 号'+name(key)).join(' / ');
    duration=branch;clock=0;actions();run();showCourt();
  }
  function showCourt(){
    if(small()&&court().getBoundingClientRect().top<0)willScroll();
  }
  function willScroll(){
    court().scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  }
  function run(){
    stop();playing=true;stamp=null;paint();raf=requestAnimationFrame(tick);
  }
  function tick(ts){
    if(!playing)return;
    // The first frame timestamp can precede the click. Use only frame timestamps.
    const elapsed=stamp===null?0:Math.max(0,Math.min(100,ts-stamp));
    stamp=ts;
    clock=Math.min(duration,clock+elapsed/1000*rate);
    if(clock>=duration)stop();
    paint();if(playing)raf=requestAnimationFrame(tick);
  }
  function labelControl(){
    el('play').textContent=playing?'暂停':clock>=duration?(result?'重播选择':prior?'重播上一步':'从头演示'):'播放';
    el('phase').textContent=clock>=duration?(result?'结果':'决策点'):(result?'处理 ':'跑位 ')+'0:'+pad(clock);
    el('seek').value=1000*clock/duration;
  }
  function paint(){
    const finished=clock>=duration;
    const snapshot=(result||prior)?.frame(clock/duration)??root.start(clock/duration);
    visible=snapshot;
    const focused=result?result.focus:state.focus;
    draw(snapshot,focused);
    labelControl();
    const done=finished&&result;
    el('board').textContent=done&&!result.next?'带入决策点':'带到战术板';
    el('after').hidden=!done;
    el('next').hidden=!done?.next;
    const read=lesson.id==='T09'?'观察红 5 号和弱侧红 2 号。可换一种防守，对比同一传球。':
      lesson.id==='T25'?'观察红 4 号。蓝 5 号切向篮下时，蓝 4 号在外线接应。':
      '金圈标出红 '+n(focused)+' 号。看他和蓝 '+n(state.target)+' 号之间的距离，再决定怎么处理。';
    const title=done?result.title:result?'蓝 '+n(state.owner)+' 号'+name(action):
      finished?(prior?'下一步怎么打？':'观察防守，选择处理方式'):prior?'回看上一步':'起手跑位';
    const body=done?result.why:result?'观察防守人的移动和球路。':
      prior?'现在蓝 '+n(state.owner)+' 号持球。可以继续处理，或回到最初的决策点。':read;
    if(el('result').textContent!==title)el('result').textContent=title;
    if(el('why').textContent!==body)el('why').textContent=body;
    const tone=!done?'':(['turnover','tight','block','contest','long','stopped'].includes(result.kind)?'risk':'good');
    el('feedback').dataset.tone=tone;
    const brief=el('brief');
    brief.hidden=!done;
    if(done){brief.textContent=result.title+' · '+result.why;brief.dataset.tone=tone}
    if(finished)court().setAttribute('aria-label',lesson.title+'。'+title+'。'+body);
  }
  function coordinates(e){
    const rect=court().getBoundingClientRect();
    return [(840*(e.clientX-rect.left)/rect.width-view.x)/view.k,
            (720*(e.clientY-rect.top)/rect.height-view.y)/view.k];
  }
  function pointerDown(e){
    if(!e.isPrimary||e.button!==0||playing||result||clock<duration)return;
    const point=coordinates(e);
    const key=Object.keys(visible.p).sort((a,b)=>E.dist(point,visible.p[a])-E.dist(point,visible.p[b]))[0];
    if(E.dist(point,visible.p[key])>(state.full?60:35))return;
    if(!key)return;
    court().setPointerCapture(e.pointerId);
    drag={key,x:e.clientX,y:e.clientY};
  }
  function pointerMove(e){
    if(!drag||!e.isPrimary)return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
    const k=drag.key;
    if(prior||(state.entry&&k===state.owner)){drag.moved=true;return}
    drag.moved=true;
    const target=E.inside(coordinates(e),state.full);
    if(state.full&&state.positions[k][1]<=684&&k===state.owner)target[1]=Math.min(651,target[1]);
    edits[k]=target;
    rebuild();
  }
  function pointerUp(e){
    if(!drag||!e.isPrimary)return;
    const {key,moved}=drag;drag=null;
    if(!moved&&E.actions(state).includes(key))choose(key);
  }
  function draw(frame,focus){
    const c=ctx(),full=state.full;
    c.setTransform(2,0,0,2,0,0);c.lineJoin='round';c.lineCap='round';
    c.fillStyle=paper;c.fillRect(0,0,840,720);
    const line=(pts,color='#517269',w=3,dash=[])=>{
      c.strokeStyle=color;c.lineWidth=w;c.setLineDash(dash);c.beginPath();
      pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.setLineDash([]);
    };
    const circle=(pt,r,fill,stroke,w=3,a=0,b=Math.PI*2)=>{
      c.beginPath();c.arc(...pt,r,a,b);
      if(fill){c.fillStyle=fill;c.fill()}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
    };
    const text=(str,x,y,size,color)=>{
      c.font='bold '+size+'px -apple-system, "PingFang SC", sans-serif';
      c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y);
    };
    for(let i=0;i<840;i+=28){line([[i,0],[i,720]],'#ebddc7',.9);line([[0,i],[840,i]],'#ebddc7',.9)}
    view=full?{x:219,y:25,k:.48}:inboundView()?{x:41,y:47,k:.9}:{x:0,y:0,k:1};
    if(full){
      text('进攻方向',105,357,26,green);
      line([[105,322],[105,224]],green,6);line([[89,244],[105,224],[121,244]],green,5);
    }
    c.save();c.translate(view.x,view.y);c.scale(view.k,view.k);
    function half(){
      const color='#517269',w=full?5:3;
      c.fillStyle='#dbebdc';c.fillRect(290,36,256,304);
      c.strokeStyle=color;c.lineWidth=w;
      c.strokeRect(30,36,774,648);c.strokeRect(290,36,256,304);
      for(const x of [76,760])line([[x,36],[x,194]],color,w);
      const a=Math.atan2(70,342);
      circle(E.rim,349,null,color,w,a,Math.PI-a);
      circle([418,340],94,null,color,w,0,Math.PI);
      c.setLineDash([10,9]);circle([418,340],94,null,color,w,Math.PI,2*Math.PI);c.setLineDash([]);
      circle([418,684],94,null,color,w,Math.PI,2*Math.PI);
      circle(E.rim,65,null,color,w,0,Math.PI);
      line([[368,99],[468,99]],ink,w+3);line([[418,99],[418,113]],ink,w+1);
      circle(E.rim,14,null,'#ce632f',5);
    }
    half();
    if(full){c.save();c.translate(0,1368);c.scale(1,-1);half();c.restore()}
    const {p,b,arc=0}=frame;
    if(!result&&state===root){
      const u=clock/duration;
      const earlier=root.start(Math.max(0,u-.24));
      for(const key of [state.owner,state.target,focus]){
        const origin=earlier.p[key];
        if(E.dist(origin,p[key])>42)line([origin,p[key]],key[0]==='A'?blue+'88':red+'88',5,[9,10]);
      }
    }
    if(result)line(frame.path,action.startsWith('A')?'#ad5b1b':green,full?7:4,[9,10]);
    for(const [key,pt] of Object.entries(p)){
      const attack=key[0]==='A',r=full?32:25;
      if(key===focus)circle(pt,r+8,'#ffcc54','#ac711a',3);
      if(key===frame.held&&attack)circle(pt,r+6,null,blue,3);
      circle([pt[0]+2,pt[1]+3],r,'#19393620');
      circle(pt,r,attack?blue:red,'#fffef5',3);
      text((attack?'':'×')+n(key),pt[0],pt[1]+1,(full?32:24)-(attack?0:4),'#fff');
    }
    const radius=(full?17:12)+4*arc;
    circle(b,radius,'#ff953a','#64351a',2.5);
    line([[b[0]-radius,b[1]],[b[0]+radius,b[1]]],'#68371b',2);
    line([[b[0],b[1]-radius],[b[0]+3,b[1]],[b[0],b[1]+radius]],'#68371b',2);
    c.restore();
  }
  function inboundView(){return root.entry}
  function placeControls(){
    el(small()?'brief':'feedback').after(el('after'));
  }
  matchMedia('(max-width:900px)').addEventListener('change',placeControls);
  placeControls();
  court().addEventListener('touchstart',e=>{
    if(drag&&e.cancelable&&e.touches.length===1)e.preventDefault();
  },{passive:false});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  return {open,stop};
})();
