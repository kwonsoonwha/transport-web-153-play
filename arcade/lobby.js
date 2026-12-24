'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const T = window.LobbyText, t = T.text, history = window.LobbyHistory, shelf = $('shelf'), dialog = $('detail'), message = $('message');
  const icons = {
    search:'M17 17l5 5M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0',
    cards:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    list:'M3 5h1M3 12h1M3 19h1M8 5h13M8 12h13M8 19h13',
    star:'M12 2l3.1 6.5 7 1-5.1 5 1.3 7.3-6.3-3.5-6.3 3.5L7 14.5l-5.1-5 7-1Z',
    clock:'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
    close:'M5 5l14 14M19 5L5 19', play:'M4 2L22 12 4 22Z', more:'M9 5l7 7-7 7'
  };
  function icon(key) {
    return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(icons[key]||icons.cards)+'"/></svg>';
  }
  document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML=icon(el.dataset.icon));
  function make(tag, cls='', text='') {
    const el=document.createElement(tag);
    el.className=cls;
    el.textContent=text;
    return el;
  }
  const cache=new Map(), modes=['cards','list'], viewKey='arcade.view';
  let games, selected, filter='all';
  function view(mode) {
    shelf.classList.toggle('compact', mode==='list');
    for(const id of modes) $(id).setAttribute('aria-pressed', String(id===mode));
  }
  for(const id of modes) $(id).onclick=()=>{
    view(id);
    try {localStorage.setItem(viewKey,id);} catch {}
  };
  function syncView(){
    try {view(localStorage.getItem(viewKey)==='list'?'list':'cards');}
    catch {view('cards');}
  }
  syncView();
  function localURL(value) {
    if(typeof value!=='string'||!value.trim())return null;
    try {
      const url=new URL(value,document.baseURI);
      if(url.origin===location.origin && /^https?:$/.test(url.protocol)) return url.href;
    }catch{}
    return null;
  }
  function realm(){
    const canvas=make('canvas');
    canvas.width=960;
    canvas.height=540;
    const c=canvas.getContext('2d');
    c.scale(.75,.75);
    window.drawRealm(c,0,330,1.5);
    window.drawLedge(c,0,0,610,1280,false,1.5);
    for(const [kind,x,dir,size] of [['hero',315,1,2.45],['stag',922,-1,1.82]]){
      c.save();
      c.translate(x,610);
      c.scale(size,size);
      window.drawFighter(c,{kind,x:0,y:0,dir,charge:1,swing:dir===1?.3:-1},1.5);
      c.restore();
    }
    return canvas;
  }
  function poster(el,g) {
    function fallback() {
      const title=make('span','',T.game(g,'title'));
      title.style.cssText='display:grid;place-items:center;height:100%;padding:10%;font-size:clamp(15px,2vw,30px);font-weight:800;text-align:center';
      el.replaceChildren(title);
    }
    try {
      if(g.id==='skyguard') return el.append($('skyguard').content.cloneNode(true));
      if(g.id==='emberfall'&&!g.cover) return el.append(realm());
      const cover=localURL(g.cover);
      if(cover) {
        const image=new Image();
        image.alt='';
        image.onerror=fallback;
        image.src=cover;
        return el.append(image);
      }
      const art=window.lobbyArt?.(g.id);
      if(art){el.innerHTML=art;return;}
    }catch(error){console.warn(g.id,error);}
    fallback();
  }
  function launch(g,cls='launch') {
    const a=make('a',cls);
    a.href=localURL(g.url);
    a.target='_blank';
    a.rel='noopener';
    a.setAttribute('aria-label',t('startOf',T.game(g,'title')));
    if(cls==='poster')poster(a,g);
    else {a.innerHTML=icon('play');a.append(t('start'));}
    function record(e) {
      if(e.type==='auxclick' && e.button!==1)return;
      history.launched(g.id);
      setTimeout(refresh,0);
    }
    a.onclick=record;
    a.onauxclick=record;
    return a;
  }
  function syncStar(btn,g) {
    const yes=history.favorite(g.id);
    btn.setAttribute('aria-pressed',String(yes));
    btn.title=t(yes?'dropStar':'addStar',T.game(g,'title'));
    btn.setAttribute('aria-label',btn.title);
  }
  function star(g){
    const btn=make('button','favorite');
    btn.innerHTML=icon('star');
    btn.onclick=()=>{history.toggle(g.id);refresh();};
    syncStar(btn,g);
    return btn;
  }
  function facts(g){
    const row=make('span','facts');
    for(const text of [T.game(g,'genre'),T.game(g,'players')])if(text)row.append(make('span','',text));
    return row;
  }
  function article(g){
    if(cache.has(g.id))return cache.get(g.id);
    const card=make('article'), info=make('div','info'), about=make('button','about');
    card.dataset.id=g.id;
    const title=make('span','title'), details=make('span','detail',t('info'));
    title.append(make('h2','',T.game(g,'title')),make('span','version',g.version?(/^\d/.test(g.version)?'v':'')+g.version:''));
    details.insertAdjacentHTML('beforeend',icon('more'));
    const row=facts(g);
    row.append(details);
    about.append(title,row);
    about.setAttribute('aria-label',t('infoOf',T.game(g,'title')));
    about.onclick=()=>{
      selected=g;
      describe(g);
      dialog.showModal();
      dialog.scrollTop=0;
    };
    info.append(about,launch(g));
    card.append(launch(g,'poster'),make('span','num',String(g.number||games.indexOf(g)+1).padStart(2,'0')),star(g),info);
    cache.set(g.id,card);
    return card;
  }
  function describe(g){
    $('detailTitle').textContent=T.game(g,'title');
    const shown=g.id+T.now;if($('actions').dataset.shown!==shown){$('actions').dataset.shown=shown;$('actions').replaceChildren(star(g),launch(g));}
    syncStar($('actions').querySelector('.favorite'),g);
    const body=dialog.querySelector('#body'), row=facts(g), stats=make('div','stat');
    if(g.version)row.append(make('span','',t('version',g.version)));
    body.replaceChildren(row,make('p','',T.game(g,'description')),stats);
    function stat(label,value){
      const item=make('span','',label);
      item.append(make('strong','',value));stats.append(item);
    }
    const score=history.score(g.id), last=history.last(g.id);
    if(score!=null||['skyguard','tidebreak','emberfall'].includes(g.id))stat(t('best'),score==null?t('none'):t('points',score.toLocaleString(T.locale)));
    stat(t('runs'),t('times',history.count(g.id)));
    if(last)stat(t('last'),new Date(last).toLocaleString(T.locale,{dateStyle:'short',timeStyle:'short'}));
    if(Array.isArray(g.controls)&&g.controls.length){
      const keys=make('dl');
      for(const [label,text] of T.game(g,'controls'))keys.append(make('dt','',label),make('dd','',text));
      body.append(make('h3','',t('controls')),keys);
    }
  }
  $('dismiss').onclick=()=>dialog.close();
  dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  };
  const normalize=s=>s.normalize('NFC').toLowerCase().replace(/\s/g,'');
  function refresh(){
    if(!games)return;
    const query=normalize($('search').value),recent=history.recent();
    let rows=games.filter(g=>normalize([g.title,g.genre,T.game(g,'title'),T.game(g,'genre'),g.i18n?.en?.title||'',g.id].join(' ')).includes(query));
    if(filter==='favorite')rows=rows.filter(g=>history.favorite(g.id));
    if(filter==='recent')rows=rows.filter(g=>recent.includes(g.id)).sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id));
    $('count').textContent=t('count',rows.length);
    const cards=rows.map(article);
    for(const [i,card] of cards.entries())syncStar(card.querySelector('.favorite'),rows[i]);
    if(cards.length!==shelf.childElementCount||cards.some((c,i)=>shelf.children[i]!==c))shelf.replaceChildren(...cards);
    message.hidden=!!cards.length;
    if(!cards.length){
      message.textContent=t(query?'noResult':filter==='favorite'?'noFavorite':filter==='recent'?'noRecent':'empty');
      if(filter!=='all'||query){
        const reset=make('button','',t('showAll'));
        reset.onclick=()=>{$('search').value='';document.querySelector('[data-filter="all"]').click();};
        message.append(reset);
      }
    }
    if(dialog.open)describe(selected);
  }
  const tabs=document.querySelectorAll('[data-filter]');
  for(const tab of tabs)tab.onclick=()=>{
    filter=tab.dataset.filter;
    for(const btn of tabs)btn.setAttribute('aria-pressed',String(btn===tab));
    refresh();
  };
  $('search').oninput=refresh;
  window.addEventListener('pageshow',()=>{syncView();if(T.sync())relabel();refresh();});
  window.addEventListener('storage',e=>{if(!e.key||e.key===viewKey)syncView();if(T.sync())relabel();refresh();});
  function relabel(){$('lang').value=T.now;cache.clear();shelf.replaceChildren();if(!games)message.textContent=t('loading');}
  for(const [id,name] of Object.entries(T.NAMES)){const o=make('option','',name);o.value=id;o.lang=id;$('lang').append(o);}
  $('lang').onchange=()=>{T.pick($('lang').value);relabel();if(games)refresh();else load();};
  T.apply();$('lang').value=T.now;
  async function load(){
    message.textContent=t('loading');
    try {
      const response=await fetch('games.json',{cache:'no-cache'});
      if(!response.ok)throw Error(response.status);
      const data=await response.json();
      const seen=new Set();
      games=data.filter(g=>g?.title && typeof g.id==='string' && localURL(g.url) && !seen.has(g.id) && seen.add(g.id));
      refresh();
    }catch(error){
      console.warn(error);
      const again=make('button','',t('again'));
      again.onclick=load;
      message.hidden=false;
      message.replaceChildren(t('failed'),again);
    }
  }
  load();
})();
