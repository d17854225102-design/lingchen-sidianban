const Glossary=(()=>{
  'use strict';
  const el=id=>document.getElementById('word-'+id);
  const dialog=el('entry'),input=el('search'),sort=el('sort'),list=el('list');
  const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
  const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/&/g,'and').replace(/[\s'’./‐‑–—-]/g,'');
  const words=basketballTerms.map(w=>({
    ...w,id:slug(w.en),keys:[w.zh,w.en,...w.a.split('、')].filter(Boolean).map(normalize)
  }));
  document.getElementById('term-total').textContent=words.length;
  const groups=['全部',...new Set(words.map(w=>w.g))];
  let group='全部',mounted=false,active=false;
  function node(tag,text,cls){
    const n=document.createElement(tag);
    if(text)n.textContent=text;
    if(cls)n.className=cls;
    return n;
  }
  function mount(){
    mounted=true;
    for(const name of groups){
      const b=node('button',name);
      b.onclick=()=>{group=name;render()};
      el('groups').append(b);
    }
    input.oninput=render;
    sort.onchange=render;
    render();
  }
  function english(w){
    const abbr=w.a.split('、').filter(s=>/^[A-Za-z0-9%+&/-]{1,7}$/.test(s)&&/[A-Za-z]/.test(s)&&normalize(s)!==normalize(w.en));
    const english=node('div',[w.en,...abbr.slice(0,2)].join(' · '),'word-en');
    english.lang='en';
    return english;
  }
  function render(){
    const key=normalize(input.value.trim());
    const byEnglish=sort.value==='az';
    const filtered=words.filter(w=>(group==='全部'||group===w.g)&&w.keys.some(s=>s.includes(key)));
    const rank=w=>w.keys.includes(key)?0:w.keys.some(s=>s.startsWith(key))?1:2;
    if(byEnglish)filtered.sort((a,b)=>a.en.localeCompare(b.en,'en'));
    else if(key)filtered.sort((a,b)=>rank(a)-rank(b));
    for(const b of el('groups').children)b.setAttribute('aria-pressed',b.textContent===group);
    el('count').textContent=filtered.length+' / '+words.length+' 个术语';
    const fragment=document.createDocumentFragment();
    let last='';
    for(const w of filtered){
      const heading=byEnglish?(/^\d/.test(w.en)?'0–9':w.en[0]):key?'':w.g;
      if(heading!==last)fragment.append(node('h2',heading));
      last=heading;
      const link=node('a','','word');
      link.href='#terms/'+w.id;
      link.append(node('div',w.zh,'word-head'),english(w),node('p',w.def,'word-def'));
      fragment.append(link);
    }
    if(!filtered.length){
      const empty=node('p','没有匹配的术语。','no-terms');
      const clear=node('button','清除筛选');
      clear.onclick=()=>{group='全部';input.value='';render();input.focus()};
      empty.append(clear);fragment.append(empty);
    }
    list.replaceChildren(fragment);
  }
  function details(word,tactics){
    const body=el('body');
    el('group').textContent=word.g;
    const title=node('h2',word.zh);
    title.id='word-name';
    body.replaceChildren(title,english(word));
    if(word.a)body.append(node('p','别称与写法　'+word.a,'aka'));
    body.append(node('p',word.def));
    if(word.note)body.append(node('p',word.note,'usage'));
    if(word.v.length){
      const videos=node('div','','videos');
      for(const id of word.v){
        const b=node('button','▶  '+tactics.find(t=>t.id===id).title);
        b.dataset.video=id;
        videos.append(b);
      }
      body.append(node('h3','相关战术动画'),videos);
    }
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    document.title=word.zh+' · '+word.en+' · 凌晨四点半';
  }
  function close(){
    if(history.state?.fromGlossary)history.back();
    else{history.replaceState(null,'','#terms');renderRoute()}
  }
  list.addEventListener('click',e=>{
    const a=e.target.closest('a.word');
    if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
    e.preventDefault();
    history.pushState({fromGlossary:true},'',a.hash);
    renderRoute();
  });
  el('close').onclick=close;
  dialog.oncancel=e=>{e.preventDefault();close()};
  function open(id,tactics){
    if(!mounted)mount();
    if(!active)window.scrollTo(0,0);
    active=true;
    const word=words.find(w=>'terms/'+w.id===id);
    if(word)details(word,tactics);
    else{
      if(dialog.open)dialog.close();
      if(id!=='terms')history.replaceState(null,'','#terms');
      document.title='篮球术语 · 凌晨四点半';
    }
  }
  function leave(){
    active=false;
    if(dialog.open)dialog.close();
  }
  return {open,leave};
})();
