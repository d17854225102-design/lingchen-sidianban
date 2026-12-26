/* The engine is deterministic. A reading describes one possible defensive response,
   not an estimate of shooting percentages. Coordinates match the film storyboard. */
const PlayEngine = (()=>{
  'use strict';
  const rim=[418,124], clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const toward=(a,b,n)=>mix(a,b,Math.min(1,n/Math.max(1,dist(a,b))));
  const axes=(p,team)=>Object.keys(p).filter(k=>k[0]===team).sort();
  const nearest=(point,ids,p)=>ids.slice().sort((a,b)=>dist(p[a],point)-dist(p[b],point))[0];
  const unit=(p,q)=>[q[0]-p[0],q[1]-p[1]];
  const lane=(a,b,c)=>{
    const v=unit(a,b),w=unit(a,c);
    const t=clamp((v[0]*w[0]+v[1]*w[1])/(v[0]**2+v[1]**2||1));
    return {t,gap:dist(c,mix(a,b,t))};
  };
  const number=k=>k.slice(1);
  const inside=(p,full)=>[clamp(p[0],61,775),clamp(p[1],67,full?1298:651)];
  const copy=p=>Object.fromEntries(Object.entries(p).map(([k,v])=>[k,[...v]]));
  const inbound=k=>['T73','T74','T75','T76','T80'].includes(k);
  function apart(points,hold,full){
    const keys=Object.keys(points),gap=full?70:52;
    for(let n=0;n<10;n++){
      let changed=false;
      for(let i=0;i<keys.length;i++)for(let j=0;j<i;j++){
        const a=keys[i],b=keys[j],A=points[a],B=points[b],d=dist(A,B);
        if(d>=gap-.1)continue;
        changed=true;
        const u=d?unit(A,B).map(x=>x/d):[1,0];
        const w=a===hold?0:b===hold?1:.5;
        if(w)points[a]=inside(A.map((v,k)=>v-u[k]*(gap-d)*w),full);
        if(w<1)points[b]=inside(B.map((v,k)=>v+u[k]*(gap-d)*(1-w)),full);
      }
      if(!changed)break;
    }
    return points;
  }
  function settings(id,source){
    const pnr=id==='T09',horns=id==='T25';
    const zone=['T41','T42','T43','T44'].includes(id);
    const target=pnr?'5':number(source.target);
    const press=source?.full&&[62,63,64,79].includes(+id.slice(1));
    const defenders=pnr?5:source.keys.filter(k=>k[0]==='D').length;
    return [
      [pnr?'进攻配合':'蓝 '+target+' 号跑位',pnr?['顺下','外弹','短顺下','假掩护','拒绝掩护']:
        press?['原路线','中路接应','沿边快下']:['原路线','切向篮下','拉到外线']],
      [pnr?'挡拆防守':horns?'红 4 号选择':'防守调整',pnr?['沉退','换防','夹击','延误','绕下']:
        horns?['跟外弹','收篮下','夹击持球人']:zone?['正常轮转','夹击侧翼','封底角']:['原防守','紧逼持球人','封接球路线']],
      ['协防选择',defenders===1?[]:press?['维持站位','封中路','上前夹击']:['维持站位','收缩护筐','提前补位']]
    ];
  }

  // T09 uses a full five-outside/inside lineup so the weak side can also rotate.
  function pick([route,def,help],t){
    const slip=route===3,reject=route===4;
    const on=(a,b)=>ease((t-a)/(b-a));
    const p={A1:[418,555],A2:[68,107],A3:[769,108],A4:[137,392],A5:[555,302],
             D1:[418,472],D2:[159,159],D3:[672,164],D4:[223,343],D5:[526,233]};
    const via=(a,b,c,x,y,z)=>t<y?mix(a,b,on(x,y)):mix(b,c,on(y,z));
    const outside=def===4||def===2;
    const end=reject?[254,332]:outside?[638,442]:[646,367];
    p.A1=via(p.A1,reject?[288,511]:[574,523],end,.31,.56,.86);
    p.A5=via(p.A5,slip?[510,387]:[488,457],
      [[414,228],[350,542],[419,346],[383,197],[494,302]][route],0,.28,slip?.64:.94);
    if(!slip&&t>.28&&t<.56)p.A5=[488,457];
    if(!slip&&t>=.56)p.A5=mix([488,457],[[414,228],[350,542],[419,346],null,[494,302]][route],on(.56,.94));
    const oneEnd=reject?[[327,409],[451,349],[239,404],[308,396],[309,296]][def]:
      [[690,447],mix(p.A5,rim,.16),[663,507],[655,446],[591,378]][def];
    const fiveEnd=reject?[[454,254],[310,285],[322,330],[372,318],[423,211]][def]:
      [[489,213],[598,321],[578,431],[503,273],[458,270]][def];
    p.D1=via(p.D1,def===4?[411,367]:reject?[466,468]:[461,526],oneEnd,.34,.60,.96);
    p.D5=via(p.D5,[[502,285],[538,384],[530,403],[586,440],[471,301]][def],fiveEnd,.12,.57,.94);
    p.D2=mix(p.D2,[[139,147],[356,191],[337,258]][help],on(.50,.91));
    if(help===2)p.D4=mix(p.D4,[140,195],on(.51,.97));
    return p;
  }

  function opening(id,source,opts,edits={}){
    const pnr=id==='T09',horns=id==='T25',full=!!source?.full;
    const owner=pnr?'A1':source.ball.at(-1)[1],target=pnr?'A5':source.target;
    const raw=t=>{
      const f=t*32,i=Math.min(31,Math.floor(f));
      const a=mix(source.frames[i],source.frames[i+1],f-i);
      return Object.fromEntries(source.keys.map((key,j)=>[key,a.slice(2*j,2*j+2)]));
    };
    const [route,coverage,help]=opts;
    const base=pnr?pick(opts,1):raw(1);
    const desired=copy(base),defenders=axes(base,'D');
    let focus=pnr?'D5':horns?'D4':nearest(base[target],defenders,base);
    if(!pnr){
      const ball=base[owner],right=base[target][0]>418;
      const advance=full&&ball[1]>674;
      if(route===1)desired[target]=advance?[418,ball[1]-222]:[right?490:346,191];
      if(route===2)desired[target]=advance?[right?710:126,ball[1]-338]:[right?682:154,401];
      if(horns){
        desired.D4=[[270,451],[352,222],[614,406]][coverage];
      }else if(coverage===1){
        focus=nearest(ball,defenders,base);
        desired[focus]=toward(ball,rim,full?87:57);
        if(id==='T41'||id==='T42'||id==='T43'||id==='T44'){
          const trap=nearest(ball,defenders.filter(k=>k!==focus),base);
          desired[trap]=[ball[0]-33,ball[1]+60];
        }
      }else if(coverage===2){
        const intercept=mix(ball,desired[target],.7);
        focus=nearest(intercept,defenders,base);
        desired[focus]=intercept;
      }
      if(help&&defenders.length>1){
        const point=advance?(help===1?[418,ball[1]-178]:[ball[0]+(ball[0]<418?79:-79),ball[1]+45]):
          help===1?[418,211]:toward(desired[target],rim,62);
        const helper=nearest(point,defenders.filter(k=>k!==focus),base);
        desired[helper]=point;
      }
    }
    for(const [key,point] of Object.entries(edits)){
      if(key in desired&&!(inbound(id)&&key===owner))desired[key]=inside(point,full);
    }
    const adjustmentStart=.53;
    const before=t=>{
      const p=pnr?pick(opts,t):raw(t);
      const u=ease((t-adjustmentStart)/(1-adjustmentStart));
      for(const key of Object.keys(p)){
        if(dist(base[key],desired[key])>.01)p[key]=mix(p[key],desired[key],u);
      }
      return apart(p,owner,full);
    };
    const positions=before(1);
    const ball=pnr?[[0,'A1']]:source.ball;
    // Skip the film's still introduction, preserving the first pass and defensive adjustments.
    const firstMove=pnr?1:source.frames.findIndex(frame=>frame.some((v,i)=>v!==source.frames[0][i]));
    const leadIn=Math.min(Math.max(0,firstMove-1)/32,ball[1]?.[0]??1,adjustmentStart);
    function start(t){
      t=leadIn+(1-leadIn)*clamp(t);
      const p=before(t);
      let i=0;
      while(i+1<ball.length&&ball[i+1][0]<=t)i++;
      const [at,k]=ball[i],next=ball[i+1];
      let b=hand(p[k],full);
      if(next&&next[1]!==k){
        const x=hand(before(at)[k],full),y=hand(before(next[0])[next[1]],full);
        b=mix(x,y,(t-at)/(next[0]-at));
      }
      return {p,b,held:k};
    }
    return {id,owner,target,focus,full,start,leadIn,positions,entry:inbound(id),opts};
  }
  function hand(p,full){
    const k=full?44:35;
    const angle=-Math.PI*(.18+.64*clamp((p[0]-300)/236));
    return [p[0]+k*Math.cos(angle),p[1]+k*Math.sin(angle)];
  }
  function actions(state){
    const {positions:p,owner,entry,full}=state;
    const passes=axes(p,'A').filter(k=>k!==owner&&(!full||p[owner][1]>684||p[k][1]<684));
    if(entry)return passes;
    const advance=full&&p[owner][1]>672;
    return [...passes,advance?'advance':'drive',...advance?[]:['shot'],'reset'];
  }
  function resolve(state,action){
    if(!actions(state).includes(action))throw Error('Invalid action: '+action);
    const {positions:p,owner,full,entry}=state;
    const q=copy(p),from=p[owner],def=axes(p,'D'),pass=action[0]==='A';
    const dest=pass?p[action]:rim;
    const close=nearest(dest,def,p);
    let endOwner=owner,kind,title,why,flight,focus=close,canPlay=false;
    let timing=.88,finish=0,spot=dest;
    const defender=k=>'红 '+number(k)+' 号';
    const ballName='蓝 '+number(owner)+' 号';
    if(pass){
      // Give the passer room to release around the on-ball defender.
      const threat=def.map(key=>({key,...lane(from,dest,p[key])}))
        .filter(x=>x.t>.12&&x.t<.91&&dist(p[x.key],from)>(full?121:96))
        .sort((a,b)=>a.gap-b.gap)[0];
      const deny=threat&&threat.gap<(full?33:22);
      const gap=dist(p[close],dest);
      const near=dist(rim,dest)<155;
      endOwner=deny?threat.key:action;
      focus=deny?threat.key:close;
      if(deny){
        kind='turnover'; title='传球被断';
        why=defender(focus)+'站在传球线上，提前碰到了球。先换传球角度，或找另一侧队友。';
        spot=mix(from,dest,threat.t);
        q[focus]=spot;
        timing=.82;
      }else{
        canPlay=true;
        if(state.id==='T09'&&state.opts[1]===1&&action==='A5'&&near&&close==='D1'){
          kind='mismatch';title='内线形成错位';
          why='换防把红 1 号留在篮下。蓝 5 号接球后可以利用身位，也要看协防是否到位。';
        }else if(gap<(full?110:87)){
          kind='tight';title='接球受压';
          why=defender(close)+'已贴近蓝 '+number(action)+' 号。别急着出手，观察下一传。';
        }else{
          const backcourt=full&&dest[1]>684;
          kind='open';title=near?'篮下接到球':backcourt?'后场接应':'空位接球';
          why='蓝 '+number(action)+' 号接球时，'+defender(close)+'还隔着一段距离。'+
            (near?'趁补防赶到前处理。':backcourt?'观察前场接应，尽快推进。':'可以继续投、传或突破。');
        }
        const step=gap<88?6:Math.min(47,(gap-60)*.45);
        q[close]=toward(p[close],dest,step);
      }
      if(entry)q[owner]=inside(from,full);
      flight=[hand(from,full),hand(q[endOwner],full)];
    }else if(action==='reset'){
      kind='reset';title='拉开重组';
      const sign=from[0]<418?1:-1;
      q[owner]=inside([from[0]+sign*92,from[1]+126],full);
      if(full&&from[1]<=684)q[owner][1]=Math.min(651,q[owner][1]);
      focus=nearest(from,def,p);q[focus]=toward(p[focus],q[owner],62);
      why=ballName+'带球退出拥挤区域，重新找接应点。可以再传一次或换边突破。';
      canPlay=true;
    }else if(action==='shot'){
      focus=nearest(from,def,p);
      const pressure=dist(p[focus],from),long=dist(from,rim)>445;
      const front=lane(from,rim,p[focus]);
      const contested=pressure<99&&dist(p[focus],rim)<dist(from,rim)+20;
      const blocked=contested&&pressure<71&&front.gap<39;
      kind=blocked?'block':contested?'contest':long?'long':'clear';
      title=blocked?'出手被封盖':contested?'受干扰偏出':long?'远投偏出':'空位命中';
      why=blocked?defender(focus)+'正面封住出手点。先拉开，或传给空位队友。':
          contested?defender(focus)+'在出手侧干扰，球偏离篮筐。':
          long?'出手位置离篮筐较远，试试先向前推进。':
          '这次出手前没有近距离干扰，'+ballName+'抓住了投篮窗口。';
      spot=blocked?[from[0]+(from[0]>418?-92:92),from[1]-12]:
        kind==='clear'?rim:[rim[0]+(from[0]<418?58:-58),160];
      flight=[hand(from,full),spot];
      q[focus]=toward(p[focus],from,Math.min(62,Math.max(0,pressure-54)));
      timing=.81;
    }else{
      const advance=action==='advance';
      const attack=advance?[from[0]+(from[0]>418?-91:91),from[1]-261]:toward(rim,from,68);
      const rivals=def.map(key=>({key,...lane(from,attack,p[key])}))
        .filter(x=>x.t>0&&x.gap<(full?94:72)).sort((a,b)=>a.t-b.t);
      const stop=rivals[0];
      focus=stop?stop.key:nearest(attack,def,p);
      if(stop){
        q[owner]=mix(from,attack,Math.max(0,stop.t-54/Math.max(1,dist(from,attack))));
        q[focus]=mix(from,attack,stop.t);
        title='突破被堵';kind='stopped';canPlay=true;
        why=defender(focus)+'抢先占住路线。'+ballName+'停球观察，试试把球转给空出来的队友。';
      }else if(advance){
        q[owner]=attack;kind='advance';canPlay=true;title='推进成功';
        why='持球人从防线空隙穿过，继续找前场的队友。';
      }else{
        q[owner]=attack;kind='layup';title='突破上篮';
        why='篮下没有及时补防，'+ballName+'沿空出的线路冲到篮下。';
        finish=.64;flight=[hand(attack,full),rim];
      }
      if(!stop)q[focus]=toward(p[focus],attack,Math.min(60,dist(p[focus],attack)*.36));
    }
    const path=pass?[from,spot]:action==='shot'?[from,spot]:[from,q[owner]];
    function frame(t){
      const travel=ease(t/(finish||timing));
      const pos={};
      for(const key of Object.keys(p))pos[key]=mix(p[key],q[key],travel);
      apart(pos,endOwner,full);
      const a=pass?hand(pos[endOwner],full):flight?.[1];
      let b=hand(pos[owner],full);
      let arc=0;
      if(flight&&t>=finish){
        const u=clamp((t-finish)/(timing-finish));
        b=mix(flight[0],a,u);
        arc=Math.sin(Math.PI*u);
        b[1]-=arc*(pass?8:kind==='block'?36:55);
      }
      return {p:pos,b,arc,path,held:t>=timing?endOwner:owner};
    }
    const end=frame(1).p;
    const next=canPlay?{...state,positions:end,owner:endOwner,entry:false,focus}:null;
    return {frame,kind,title,why,focus,next,path};
  }
  return {opening,actions,resolve,settings,hand,dist,inside,axes,rim};
})();
if(typeof module!=='undefined')module.exports=PlayEngine;
