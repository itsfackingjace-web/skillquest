// ---- 167. Dev Suite > Admin: bug inbox, players and gifts, news and events, economy (+ the game side of them) ----
// Database (rules in database.rules.json; devs = uids under devs/):
//   bugs/<id>        the in-game reports (061's BUG button); devs read them and set st ('fixed'|'wont'|'') and re (a reply)
//   saves/<uid>      devs can read anyone's account save (read only: the Players view)
//   gifts/<uid>/<id> {k item, n, g gold, m message, t, f from} written by devs; the player's game takes each one exactly once
//                    (a transaction removes it, the items/gold go to the bag) and shows the message. A reply to a bug
//                    report is a gift with only a message.
//   news             {m, t, until}: a banner at the top of everyone's screen until it's dismissed or runs out
//   events           {n name, xp multiplier, until}: XP gains are multiplied while it runs (outermost addXp), with a pill
// The Admin tab reads these straight from the database (not the asset library: nothing here needs publishing).
(()=>{const FBx=()=>window.SQFB,MPx=()=>window.SQMP,uid=()=>{const m=MPx();return m&&m.user&&m.user.uid};
 const esc2=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const lvFromXp=x=>{let L=1;while(L<99&&typeof XT!=='undefined'&&x>=XT[L])L++;return L};
 // ======================= game side =======================
 let EV=null,NEWS=null,giftsOn=null;
 // ---- gifts ----
 function giftsWatch(){const F=FBx(),u=uid();if(!F||!u||giftsOn===u)return;giftsOn=u;const d=F.db;
  d.onValue(d.ref(F.D,'gifts/'+u),s=>{const v=s.val()||{};for(const id of Object.keys(v))claim(id)},()=>{giftsOn=null})}
 const busy=new Set();
 async function claim(id){if(busy.has(id))return;busy.add(id);const F=FBx(),u=uid();if(!F||!u){busy.delete(id);return}const d=F.db;let got=null;
  try{const r=await d.runTransaction(d.ref(F.D,'gifts/'+u+'/'+id),cur=>{got=cur;return null});LOG.push([id,r&&r.committed,!!got]);
   if(r&&r.committed&&got){const parts=[];if(got.k&&INAME[got.k]&&got.n>0){inv[got.k]=(inv[got.k]|0)+(got.n|0);parts.push((got.n|0)+' × '+INAME[got.k])}
    if(got.g>0){GLD+=got.g|0;parts.push((got.g|0)+' gold')}
    const msg=(got.m?String(got.m).slice(0,500):'')+(parts.length?(got.m?' ':'')+'You received '+parts.join(' and ')+'.':'');
    if(msg){try{mpLog('game','📬 From the developer: '+msg)}catch(e){self.SQERR&&SQERR(e,'161-1')}say('📬 '+msg);msgT=8;try{sfx('quest')}catch(e){self.SQERR&&SQERR(e,'161-2')}}
    try{saveLocal(true);saveCloud(true)}catch(e){self.SQERR&&SQERR(e,'161-3')}}}catch(e){console.warn('gift',e);LOG.push([id,'error',String(e&&e.message||e)])}busy.delete(id)}
 // also look for waiting gifts every 15 s (in case the listener never delivered them)
 const LOG=[];setInterval(async()=>{try{const F=FBx(),u=uid();if(!F||!u)return;const d=F.db,s=await d.get(d.ref(F.D,'gifts/'+u)),v=s.val()||{};for(const id of Object.keys(v))claim(id)}catch(e){LOG.push(['poll','error',String(e&&e.message||e)])}},15000);
 // ---- fixes from the developer: fixes/<uid>/<id> {op, k, n, b, m, t, f}, taken once like gifts ----
 //   take  remove n of item k from the bag (k 'gold' = gold)    restore  load backup bak/<uid>/<b>    home  go back to Hollow's spawn
 let fixOn=null;const fbusy=new Set();
 function fixesWatch(){const F=FBx(),u=uid();if(!F||!u||fixOn===u)return;fixOn=u;const d=F.db;d.onValue(d.ref(F.D,'fixes/'+u),s=>{for(const id of Object.keys(s.val()||{}))applyFix(id)},()=>{fixOn=null})}
 async function applyFix(id){if(fbusy.has(id)||(window.SQSTRICT&&SQSTRICT.lost))return;fbusy.add(id);const F=FBx(),u=uid();if(!F||!u){fbusy.delete(id);return}const d=F.db;let got=null;
  try{const r=await d.runTransaction(d.ref(F.D,'fixes/'+u+'/'+id),cur=>{got=cur;return null});LOG.push(['fix:'+id,r&&r.committed,!!got]);
   if(r&&r.committed&&got){let what='';const n=Math.max(0,Math.min(1e8,+got.n||0));
    if(got.op==='take'){if(got.k==='gold'){const t=Math.min(GLD,n);GLD-=t;what='The developer removed '+t+' gold.'}
     else if(got.k&&INAME[got.k]){const t=Math.min(inv[got.k]|0,n);inv[got.k]=(inv[got.k]|0)-t;what=t?'The developer removed '+t+' × '+INAME[got.k]+' from your bag.':''}}
    else if(got.op==='restore'&&typeof got.b==='string'){const s2=await d.get(d.ref(F.D,'bak/'+u+'/'+got.b));let S=null;try{S=JSON.parse(s2.val().json)}catch(e){self.SQERR&&SQERR(e,'161-4')}
     if(S&&S.v==1){try{if(SCENE&&typeof leaveScene==='function')leaveScene()}catch(e){self.SQERR&&SQERR(e,'161-5')}applySave(S);try{hideCreator()}catch(e){self.SQERR&&SQERR(e,'161-6')}what='The developer restored your game to '+new Date(+s2.val().at||0).toLocaleString()+'.'}else what=''}
    else if(got.op==='home'){const S=snap();S.p={...S.p,x:SPX,y:SPY};delete S.region;try{if(SCENE&&typeof leaveScene==='function')leaveScene()}catch(e){self.SQERR&&SQERR(e,'161-7')}applySave(S);what='The developer moved you back to the start of Hollow.'}
    const msg=[what,got.m?String(got.m).slice(0,500):''].filter(Boolean).join(' ');
    if(msg){try{mpLog('game','📬 '+msg)}catch(e){self.SQERR&&SQERR(e,'161-8')}say('📬 '+msg);msgT=8;try{sfx('quest')}catch(e){self.SQERR&&SQERR(e,'161-9')}}
    try{svg()}catch(e){self.SQERR&&SQERR(e,'161-10')}try{saveLocal(true);saveCloud(true)}catch(e){self.SQERR&&SQERR(e,'161-11')}}}catch(e){console.warn('fix',e);LOG.push(['fix:'+id,'error',String(e&&e.message||e)])}fbusy.delete(id)}
 setInterval(async()=>{try{fixesWatch();const F=FBx(),u=uid();if(!F||!u)return;const d=F.db,s=await d.get(d.ref(F.D,'fixes/'+u));for(const id of Object.keys(s.val()||{}))applyFix(id)}catch(e){self.SQERR&&SQERR(e,'161-12')}},15000);
 setTimeout(()=>{try{fixesWatch()}catch(e){self.SQERR&&SQERR(e,'161-13')}},3000);setInterval(()=>{try{fixesWatch()}catch(e){self.SQERR&&SQERR(e,'161-14')}},2000);
 // ---- news banner ----
 const nb=document.createElement('div');nb.id='sqnews';nb.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 44px);z-index:30;display:none;max-width:min(560px,calc(100vw - 24px));box-sizing:border-box;background:#f8f0d8;color:#403018;border:3px solid #806028;box-shadow:inset 0 0 0 2px #e8c878;padding:7px 34px 7px 12px;font:600 14px '+PF+';line-height:1.35;pointer-events:auto';
 nb.innerHTML='<span></span><button aria-label="Close" style="position:absolute;right:4px;top:3px;border:0;background:none;font:700 18px system-ui;color:#806028;cursor:pointer">×</button>';document.body.appendChild(nb);
 const seenKey=()=>'sq_news_'+(NEWS&&NEWS.t||0);
 nb.querySelector('button').onclick=e=>{e.stopPropagation();try{localStorage.setItem(seenKey(),'1')}catch(_){self.SQERR&&SQERR(_,'161-15')}nb.style.display='none'};
 for(const ev of['touchstart','pointerdown','mousedown'])nb.addEventListener(ev,e=>e.stopPropagation());
 function showNews(){let seen=false;try{seen=!!localStorage.getItem(seenKey())}catch(e){self.SQERR&&SQERR(e,'161-16')}const on=NEWS&&NEWS.m&&(!NEWS.until||NEWS.until>Date.now())&&!seen&&!(window.SQTITLE&&SQTITLE());
  nb.style.display=on&&!pnOpen&&!menuOpen?'block':'none';if(on)nb.querySelector('span').textContent='📢 '+NEWS.m}
 // ---- events (XP multiplier) ----
 const evOn=()=>EV&&EV.xp>1&&EV.until>Date.now();
 {SQADDXP.wrap('161',_ax=>function(i,x){if(x>0&&evOn())x=Math.round(x*Math.min(5,EV.xp));return _ax.call(this,i,x)})}
 const pill=document.createElement('div');pill.id='sqevp';pill.style.cssText='position:fixed;right:10px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:25;display:none;background:#2a1838;color:#f8e0ff;border:2px solid #a050d0;padding:3px 9px;font:700 12px '+PF+';pointer-events:none';document.body.appendChild(pill);
 function showEv(){const on=evOn()&&!(window.SQTITLE&&SQTITLE())&&!pnOpen&&!menuOpen;pill.style.display=on?'block':'none';if(on){const m=Math.max(0,Math.ceil((EV.until-Date.now())/60000));pill.textContent='✨ '+(EV.n||'Bonus XP')+' · ×'+EV.xp+' XP · '+(m>90?Math.round(m/60)+' h':m+' min')+' left'}}
 let wired=false;function wire(){const F=FBx();if(!F||wired||!uid())return;wired=true;const d=F.db;
  d.onValue(d.ref(F.D,'news'),s=>{NEWS=s.val();showNews()},()=>{});d.onValue(d.ref(F.D,'events'),s=>{EV=s.val();showEv()},()=>{})}
 setInterval(()=>{try{wire();giftsWatch();showNews();showEv()}catch(e){self.SQERR&&SQERR(e,'161-17')}},2000);
 window.SQADMIN={claim,applyFix,LOG,get news(){return NEWS},get event(){return EV},evOn,lvFromXp};
 // ======================= the Dev Suite tab =======================
 if(!window.SQSUITE||!SQSUITE.addTab)return;const API=SQSUITE.api,{S,E,toast,fail}=API;
 const T={view:'bugs',deaths:null,df:'',bugs:null,bf:'open',shot:null,lb:null,q:'',pl:null,plS:null,eco:null,busy:false};
 const D=()=>FBx().db,ref=p=>D().ref(FBx().D,p),get=async p=>(await D().get(ref(p))).val();
 const ago=t=>{if(!t)return'';const s=(Date.now()-t)/1000;return s<3600?Math.round(s/60)+' min ago':s<86400*2?Math.round(s/3600)+' h ago':Math.round(s/86400)+' days ago'};
 // Nov 29 (Jace: page them): the reports come 50 at a time, newest first ("Load older" for more), instead of every report ever sent, and a
 // screenshot is downloaded when you open it (new reports keep it in bugshots/<id>, hs:1; older ones still carry it inline as shot).
 const BPAGE=50;
 async function loadBugs(older){T.busy=true;API.draw();try{const d=D();const ks=T.bugs?Object.keys(T.bugs).sort():[];
   const q=older&&ks.length?d.query(ref('bugs'),d.orderByKey(),d.endBefore(ks[0]),d.limitToLast(BPAGE)):d.query(ref('bugs'),d.orderByKey(),d.limitToLast(BPAGE));
   const v=(await d.get(q)).val()||{};T.bugs=older?{...v,...(T.bugs||{})}:v;T.bugMore=Object.keys(v).length>=BPAGE}catch(e){fail(e);if(!T.bugs)T.bugs={}}T.busy=false;API.draw()}
 async function loadShot(id){T.shots=T.shots||{};if(T.shots[id])return;T.shots[id]='…';API.draw();try{T.shots[id]=await get('bugshots/'+id)||''}catch(e){fail(e);T.shots[id]=''}API.draw()}
 async function loadLb(){T.busy=true;API.draw();try{T.lb=await get('lb')||{}}catch(e){fail(e);T.lb={}}T.busy=false;API.draw()}
 async function loadPlayer(u){T.pl=u;T.plS=null;T.plG=null;T.plF=null;T.plB=null;API.draw();get('gifts/'+u).then(v=>{T.plG=v||{};API.draw()}).catch(()=>{});get('fixes/'+u).then(v=>{T.plF=v||{};API.draw()}).catch(()=>{});get('bak/'+u).then(v=>{T.plB=v||{};API.draw()}).catch(e=>{T.plB={_err:String(e.message||e)};API.draw()});try{const v=await get('saves/'+u);T.plS=v&&v.json?JSON.parse(v.json):{none:1}}catch(e){fail(e);T.plS={none:1}}API.draw()}
 const nameOf=u=>{const r=T.lb&&T.lb[u];return r&&r.n||u.slice(0,8)};
 function bugsView(){if(!T.bugs){if(!T.busy)loadBugs();return'<p class="dv-mut">Loading reports…</p>'}
  const L=Object.entries(T.bugs).filter(([,b])=>b&&b.t).sort((a,b)=>b[1].t-a[1].t),st=b=>b.st||'';
  const shown=L.filter(([,b])=>T.bf==='all'||(T.bf==='open'?!st(b):!!st(b)));
  let h='<div class="dv-row" style="flex-wrap:wrap">'+[['open','Open'],['done','Done'],['all','All']].map(([k,n])=>'<button class="dv-b'+(T.bf===k?' dv-tl dv-on':'')+'" data-adm="bf:'+k+'">'+n+' ('+L.filter(([,b])=>k==='all'||(k==='open'?!st(b):!!st(b))).length+')</button>').join('')+'<button class="dv-b" data-adm="rbugs">↻ Refresh</button><span class="dv-mut">The newest '+L.length+' reports'+(T.bugMore?'':' (all of them)')+'</span></div>';
  for(const[id,b]of shown.slice(0,80)){const i=b.info||{};h+='<div class="dv-card" style="margin:8px 0"><div class="dv-row" style="flex-wrap:wrap;gap:6px"><b>'+esc2(b.n||'?')+'</b><span class="dv-mut">'+esc2(new Date(b.t).toLocaleString())+' · '+ago(b.t)+' · '+esc2(i.where||i.region||'')+' · '+(i.pc?'PC':'phone')+(i.pad?' + controller':'')+' · v'+esc2(i.v||'?')+'</span>'+(st(b)?'<span class="dv-mut" style="color:#7c6">✔ '+esc2(st(b))+'</span>':'')+'</div>'+
   '<p style="margin:6px 0;white-space:pre-wrap">'+esc2(b.what||'(no text)')+'</p>'+(b.exp?'<p class="dv-mut" style="margin:4px 0">Expected: '+esc2(b.exp)+'</p>':'')+(i.last?'<p class="dv-mut" style="margin:4px 0;font-size:12px">Last messages: '+esc2(i.last)+'</p>':'')+(b.re?'<p style="margin:4px 0;color:#9bf">↩ Your reply: '+esc2(b.re)+'</p>':'')+
   '<div class="dv-row" style="flex-wrap:wrap">'+(b.shot||b.hs?'<button class="dv-b" data-adm="shot:'+id+'">'+(T.shot===id?'Hide':'Show')+' screenshot</button>':'')+
   '<button class="dv-b" data-adm="st:'+id+':'+(st(b)?'':'fixed')+'">'+(st(b)?'Reopen':'Mark fixed')+'</button>'+(st(b)?'':'<button class="dv-b" data-adm="st:'+id+':wont">Won\'t fix</button>')+
   '<button class="dv-b" data-adm="rep:'+id+'">'+(T.repOpen===id?'Cancel reply':'Reply…')+'</button>'+(i.where&&isFinite(i.x)?'<button class="dv-b" data-adm="go:'+id+'">Go there</button>':'')+(b.u?'<button class="dv-b" data-adm="pl:'+esc2(b.u)+'">Player</button>':'')+'</div>'+
   (T.repOpen===id?'<div style="margin-top:8px"><textarea data-rpt="1" maxlength="500" rows="2" style="width:100%">'+esc2(b.re||'Thanks! This is fixed in the latest update.')+'</textarea><button class="dv-b dv-pri" data-adm="repsend:'+id+'">Send reply</button> <small class="dv-mut">They get it in the game.</small></div>':'')+(T.shot===id?(()=>{const src=b.shot||(T.shots&&T.shots[id]);return src==='…'?'<p class="dv-mut">Loading the screenshot…</p>':src?'<img alt="Screenshot" src="'+esc2(src)+'" style="max-width:100%;margin-top:8px;border:1px solid #333">':(T.shots&&id in T.shots?'<p class="dv-mut">The screenshot is missing.</p>':'')})():'')+'</div>'}
  if(!shown.length)h+='<p class="dv-mut">Nothing here'+(T.bugMore?' in the newest '+L.length+'.':'.')+'</p>';if(T.bugMore)h+='<button class="dv-b" data-adm="bolder"'+(T.busy?' disabled':'')+'>Load older reports</button>';return h}
 // ---- deaths (252): who fell, where, and to what ----
 {const st=document.createElement('style');st.textContent='.dv-dtab{width:100%;font-size:12px;border-collapse:collapse}.dv-dtab th{text-align:left;opacity:.7}.dv-dtab td,.dv-dtab th{padding:3px 6px;border-bottom:1px solid rgba(128,128,128,.25);vertical-align:top}';document.head.appendChild(st)}
 async function loadDeaths(){T.busy=true;API.draw();try{const d=D();T.deaths=(await d.get(d.query(ref('deaths'),d.orderByKey(),d.limitToLast(400)))).val()||{}}catch(e){fail(e);T.deaths={}}T.busy=false;API.draw()}
 function deathsView(){if(!T.deaths){if(!T.busy)loadDeaths();return'<p class="dv-mut">Loading deaths…</p>'}
  const L=Object.entries(T.deaths).filter(([,x])=>x&&x.t).sort((a,b)=>b[1].t-a[1].t),key=x=>(x.m?x.m+' · ':'')+x.by;
  const day=L.filter(([,x])=>Date.now()-x.t<864e5);const top=(arr,f)=>{const c={};for(const[,x]of arr){const k=f(x);c[k]=(c[k]||0)+1}return Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,10)};
  const unseen=x=>x.by==='Ouch!'&&(x.ms<0||x.ms>400);
  let h='<div class="dv-row" style="flex-wrap:wrap"><input class="dv-in" data-adq-d placeholder="Filter: name, place or cause" value="'+esc2(T.df)+'" style="flex:1;min-width:180px"><button class="dv-b" data-adm="rdeaths">↻ Refresh</button></div>'+
   '<div class="dv-card" style="margin:8px 0"><b>Last 24 h: '+day.length+' falls</b> ('+day.filter(([,x])=>unseen(x)).length+' to a monster nobody could see)<p style="font-size:12px;margin:4px 0">Causes: '+top(day,key).map(([k,n])=>esc2(k)+' ×'+n).join(' · ')+'</p><p style="font-size:12px;margin:4px 0">Places: '+top(day,x=>x.w).map(([k,n])=>esc2(k)+' ×'+n).join(' · ')+'</p></div>';
  const q=T.df.trim().toLowerCase(),shown=L.filter(([,x])=>!q||[x.n,x.w,x.by,x.m].some(v=>String(v||'').toLowerCase().includes(q)));
  h+='<table class="dv-dtab"><tr><th>When</th><th>Who</th><th>Where</th><th>What got them</th><th>Monster</th><th>Lv</th><th></th></tr>';
  for(const[id,x]of shown.slice(0,150))h+='<tr'+(unseen(x)?' style="color:#f88"':'')+'><td>'+esc2(ago(x.t))+'</td><td>'+esc2(x.n||'?')+'</td><td>'+esc2(x.w)+(x.dk?' 🌙':'')+'</td><td>'+esc2(x.by)+(x.h>1?' <span class="dv-mut">('+x.h+' hits)</span>':'')+'</td><td>'+esc2(x.m||'')+(x.m?' <span class="dv-mut">'+(x.md|0)+'px, '+(x.ms<0?'never seen':(x.ms|0)+'ms')+'</span>':'')+'</td><td>'+(x.lv|0)+'</td><td>'+(x.u?'<button class="dv-b" data-adm="pl:'+esc2(x.u)+'">Player</button>':'')+'</td></tr>';
  return h+'</table>'+(shown.length>150?'<p class="dv-mut">Showing the newest 150 of '+shown.length+'.</p>':'')+'<p class="dv-mut" style="font-size:12px">Red rows: "Ouch!" from a monster that wasn\'t on screen.</p>'}
 function playersView(){if(!T.lb){if(!T.busy)loadLb();return'<p class="dv-mut">Loading players…</p>'}
  const q=T.q.toLowerCase(),L=Object.entries(T.lb).filter(([,r])=>r&&r.n&&(!q||String(r.n).toLowerCase().includes(q))).sort((a,b)=>(b[1].t||0)-(a[1].t||0));
  let h='<div class="dv-spr'+(T.pl?' dv-has':'')+'"><div class="dv-ls"><input type="search" placeholder="Search '+Object.keys(T.lb).length+' players" value="'+esc2(T.q)+'" data-adq="1"><div class="dv-grid" style="grid-template-columns:1fr">';
  for(const[u,r]of L.slice(0,200))h+='<button class="dv-it'+(T.pl===u?' dv-on':'')+'" data-adm="pl:'+esc2(u)+'" style="flex-direction:row;justify-content:space-between;padding:7px 10px"><span>'+esc2(r.n)+'</span><small class="dv-mut">'+ago(r.t)+'</small></button>';
  h+='</div></div><div class="dv-ed">';
  if(!T.pl)h+='<div class="dv-card"><b>Players</b><p class="dv-mut">Pick a player to see their character and send them a gift (items, gold and a message: it arrives in their bag the next time they play, or right away if they\'re on).</p></div>';
  else if(!T.plS)h+='<p class="dv-mut">Loading…</p>';
  else if(T.plS.none)h+='<div class="dv-card"><b>'+esc2(nameOf(T.pl))+'</b><p class="dv-mut">No account save.</p>'+giftForm()+'</div>';
  else{const S2=T.plS,xp=Array.isArray(S2.xp)?S2.xp:[],lv=xp.map(lvFromXp),tot=lv.reduce((a,b)=>a+b,0),inv2=S2.inv||{},items=Object.entries(inv2).filter(([k,n])=>n>0).sort((a,b)=>b[1]-a[1]);
   const reg=S2.region&&S2.region.id||'hollow',nm=S2.ch&&S2.ch.name||nameOf(T.pl);
   h+='<div class="dv-card"><div class="dv-row" style="flex-wrap:wrap"><b style="font-size:16px">'+esc2(nm)+'</b><span class="dv-mut">total level '+tot+' · '+(S2.gold|0).toLocaleString()+' gold · on '+esc2(reg)+' · saved '+ago(S2.savedAt)+'</span></div>'+
    '<p class="dv-mut" style="margin:6px 0">'+lv.map((L,i)=>esc2((typeof SKN!=='undefined'&&SKN[i])||'Skill '+i)+' '+L).join(' · ')+'</p>'+
    '<p class="dv-mut" style="margin:6px 0">Uid: <code>'+esc2(T.pl)+'</code></p>'+
    homesLine(S2)+'<details><summary class="dv-mut">Bag ('+items.length+' kinds)</summary><p style="font-size:12px">'+items.map(([k,n])=>esc2(INAME[k]||k)+' ×'+n).join(', ')+'</p></details>'+giftForm()+fixForm(items)+bakView()+'</div>'}
  return h+'</div></div>'}
 const waiting=()=>{const G=T.plG;if(!G)return'';const L=Object.values(G).filter(Boolean);return'<p class="dv-mut" style="margin:6px 0">'+(L.length?'⏳ Waiting to be picked up: '+L.map(g=>(g.k?(g.n||1)+' × '+esc2(INAME[g.k]||g.k):'')+(g.g?' '+g.g+' gold':'')+(!g.k&&!g.g?'a message':'')).join(', ')+' (it arrives the next time their game is online).':'No gifts waiting: everything sent has been picked up.')+'</p>'};
 const homesLine=S2=>{const L=[];for(const h of[...(S2.houses||[]),...(S2.rh||[])])if(h)L.push((h.c||h.castle?'castle':'house')+(h.rg?' on '+((typeof WORLD_REGIONS!=='undefined'&&WORLD_REGIONS[h.rg]||{}).name||h.rg):' on Hollow'));const cas=(S2.inv&&S2.inv.castle)|0,hou=(S2.inv&&S2.inv.house)|0;
  return'<p class="dv-mut" style="margin:6px 0">Homes built: '+(L.length?L.map(esc2).join(', '):'none')+(cas||hou?' · in the bag: '+[cas?cas+' castle'+(cas>1?'s':''):'',hou?hou+' house'+(hou>1?'s':''):''].filter(Boolean).join(', '):'')+'</p>'};
 const OPN={take:'take away',restore:'restore a backup',home:'send to the start of Hollow'};
 function fixForm(items){const F=T.plF;const pend=F?Object.values(F).filter(Boolean):[];
  return'<div class="dv-card" style="margin-top:10px"><b>Fix their game</b><p class="dv-mut" style="margin:4px 0">Applied once by their own game: right away if they\'re playing, otherwise the next time they do. A note below is shown to them with it.</p>'+
   (pend.length?'<p class="dv-mut">⏳ Waiting: '+pend.map(x=>esc2(OPN[x.op]||x.op)+(x.op==='take'?' '+(x.n||0)+' '+esc2(x.k==='gold'?'gold':INAME[x.k]||x.k):'')).join(', ')+'</p>':'')+
   '<div class="dv-row" style="flex-wrap:wrap;margin-top:6px"><label class="dv-mut">Take away<br><select data-fx="k"><option value="gold">Gold</option>'+items.map(([k,n])=>'<option value="'+esc2(k)+'">'+esc2(INAME[k]||k)+' (has '+n+')</option>').join('')+'</select></label>'+
   '<label class="dv-mut">How many<br><input type="number" data-fx="n" min="1" max="100000000" value="1" style="width:100px"></label><button class="dv-b dv-bad" data-adm="take" style="align-self:flex-end">Take away</button></div>'+
   '<label class="dv-mut" style="display:block;margin-top:6px">Note to them <small>(optional)</small><input type="text" data-fx="m" maxlength="300" style="width:100%" placeholder="Removed the extra castle from the castle bug. Thanks for understanding!"></label>'+
   '<div class="dv-row" style="margin-top:6px"><button class="dv-b '+(S.arm==='fxhome'?'dv-arm':'')+'" data-adm="home">'+(S.arm==='fxhome'?'Tap again to send them to the start':'Send them to the start of Hollow (stuck)')+'</button></div></div>'}
 function bakView(){const B=T.plB;if(!B)return'<p class="dv-mut">Loading backups…</p>';if(B._err)return'<p class="dv-mut">Backups can\'t be read: '+esc2(B._err)+'</p>';
  const L=Object.entries(B).filter(([,v])=>v&&v.json).sort((a,b)=>(b[1].at||0)-(a[1].at||0));
  let h='<div class="dv-card" style="margin-top:10px"><b>Backups</b><p class="dv-mut" style="margin:4px 0">Their game keeps its own copies (a daily one and before big changes). Restoring replaces their whole game with that copy.</p>';
  if(!L.length)h+='<p class="dv-mut">None yet.</p>';
  for(const[k,v]of L){let S3=null;try{S3=JSON.parse(v.json)}catch(e){self.SQERR&&SQERR(e,'161-18')}const lv=S3&&Array.isArray(S3.xp)?S3.xp.map(lvFromXp).reduce((a,b)=>a+b,0):0;
   h+='<div class="dv-hl" style="flex-wrap:wrap"><span>'+esc2(new Date(v.at||0).toLocaleString())+' <small class="dv-mut">('+esc2(v.tag||'')+') · total level '+lv+' · '+((S3&&S3.gold)|0).toLocaleString()+' gold'+(S3&&S3.inv?' · '+Object.values(S3.inv).filter(n=>n>0).length+' kinds of items':'')+'</small></span>'+
    '<button class="dv-b '+(S.arm==='fxr'+k?'dv-arm':'')+'" data-adm="restore:'+esc2(k)+'">'+(S.arm==='fxr'+k?'Tap again to restore':'Restore this')+'</button></div>'}
  return h+'</div>'}
 async function sendFix(o){o.t=Date.now();o.f=uid();const m=gv('[data-fx="m"]').trim().slice(0,300);if(m)o.m=m;await D().set(ref('fixes/'+T.pl+'/x'+Date.now().toString(36)),o);T.plF=await get('fixes/'+T.pl)||{};API.draw()}
 function giftForm(){const opts=Object.keys(INAME).filter(k=>!/^eq_cu_/.test(k)||INAME[k]).sort((a,b)=>INAME[a].localeCompare(INAME[b])).map(k=>'<option value="'+k+'">'+esc2(INAME[k])+'</option>').join('');
  return'<div class="dv-card" style="margin-top:10px"><b>Send a gift</b>'+waiting()+'<div class="dv-row" style="flex-wrap:wrap;margin-top:6px"><label class="dv-mut">Item<br><select data-gf="k"><option value="">(none)</option>'+opts+'</select></label>'+
   '<label class="dv-mut">How many<br><input type="number" data-gf="n" min="1" max="1000000" value="1" style="width:80px"></label><label class="dv-mut">Gold<br><input type="number" data-gf="g" min="0" max="100000000" value="0" style="width:100px"></label></div>'+
   '<label class="dv-mut" style="display:block;margin-top:6px">Message<br><textarea data-gf="m" maxlength="500" rows="2" style="width:100%" placeholder="Sorry about the lost pet! Here\'s a new one."></textarea></label>'+
   '<div class="dv-row"><button class="dv-b dv-pri" data-adm="gift">Send</button><span class="dv-mut">Each gift is taken once, by the player\'s own game.</span></div></div>'}
 function newsView(){const N=T.newsV||{},X=T.evV||{};if(!T.newsLoaded){T.newsLoaded=1;Promise.all([get('news'),get('events')]).then(([a,b])=>{T.newsV=a||{};T.evV=b||{};API.draw()}).catch(fail)}
  const live=x=>x&&x.until>Date.now();
  return'<div class="dv-card"><b>📢 Announcement</b><p class="dv-mut">A banner at the top of everyone\'s screen (they can close it).'+(live(N)&&N.m?' Showing now: “'+esc2(N.m)+'”, '+Math.ceil((N.until-Date.now())/3600000)+' h left.':' Nothing showing.')+'</p>'+
   '<textarea data-nw="m" maxlength="300" rows="2" style="width:100%" placeholder="Double XP this weekend! / Server maintenance at 8 pm.">'+esc2(live(N)?N.m:'')+'</textarea><div class="dv-row"><label class="dv-mut">Show for <input type="number" data-nw="h" min="1" max="720" value="24" style="width:64px"> hours</label><button class="dv-b dv-pri" data-adm="news">Post</button><button class="dv-b dv-bad" data-adm="newsoff">Take down</button></div></div>'+
   '<div class="dv-card" style="margin-top:10px"><b>✨ XP event</b><p class="dv-mut">Everyone gets more XP while it runs; a small pill shows the time left.'+(live(X)?' Running now: '+esc2(X.n||'Bonus XP')+' ×'+X.xp+', '+Math.ceil((X.until-Date.now())/3600000)+' h left.':' Nothing running.')+'</p>'+
   '<div class="dv-row" style="flex-wrap:wrap"><label class="dv-mut">Name<br><input type="text" data-ev="n" maxlength="30" value="'+esc2(live(X)&&X.n||'Double XP Weekend')+'"></label><label class="dv-mut">XP ×<br><input type="number" data-ev="xp" min="1.1" max="5" step="0.1" value="'+(live(X)&&X.xp||2)+'" style="width:64px"></label><label class="dv-mut">Hours<br><input type="number" data-ev="h" min="1" max="720" value="48" style="width:64px"></label>'+
   '<button class="dv-b dv-pri" data-adm="ev" style="align-self:flex-end">Start</button><button class="dv-b dv-bad" data-adm="evoff" style="align-self:flex-end">Stop</button></div></div>'}
 async function loadEco(){T.busy=true;API.draw();try{const lb=T.lb||(T.lb=await get('lb')||{});const us=Object.keys(lb);const out={players:0,gold:0,rich:[],items:{},offers:0,last:{}};
   const saves=await Promise.all(us.map(u=>get('saves/'+u).then(v=>[u,v]).catch(()=>[u,null])));
   for(const[u,v]of saves){if(!v||!v.json)continue;let S2;try{S2=JSON.parse(v.json)}catch(e){continue}out.players++;const g=S2.gold|0;out.gold+=g;out.rich.push([lb[u]&&lb[u].n||u.slice(0,8),g,u]);for(const k in S2.inv||{}){const n=+S2.inv[k]||0;if(n>0)out.items[k]=(out.items[k]||0)+n}}
   out.rich.sort((a,b)=>b[1]-a[1]);const of=await get('market/offers')||{};out.offers=Object.keys(of).length;out.last=await get('market/last')||{};out.of=of;T.eco=out}catch(e){fail(e)}T.busy=false;API.draw()}
 function ecoView(){if(!T.eco){if(T.busy&&T.ecoAsk)return'<p class="dv-mut">Reading every account save… (this can take a moment)</p>';/* Nov 29: only when asked: it downloads every player's save */
   return'<div class="dv-card"><b>Economy</b><p class="dv-mut">Adds up gold and items over every player\'s save, plus the World Market. It downloads every save'+(T.lb?' ('+Object.keys(T.lb).length+' players)':'')+', so it only runs when you ask.</p><button class="dv-b dv-pri" data-adm="ecogo">Count it up</button></div>'}const e=T.eco;
  const top=Object.entries(e.items).sort((a,b)=>b[1]*(SELLP[b[0]]||1)-a[1]*(SELLP[a[0]]||1)).slice(0,30);
  return'<div class="dv-row"><button class="dv-b" data-adm="reco">↻ Refresh</button></div><div class="dv-card"><b>Gold</b><p>'+e.gold.toLocaleString()+' gold across '+e.players+' players (average '+Math.round(e.gold/Math.max(1,e.players)).toLocaleString()+').</p>'+
   '<p class="dv-mut">Richest: '+e.rich.slice(0,10).map(r=>'<a href="#" data-adm="pl:'+esc2(r[2])+'">'+esc2(r[0])+'</a> '+r[1].toLocaleString()).join(' · ')+'</p></div>'+
   '<div class="dv-card" style="margin-top:10px"><b>Items in bags (by total shop value)</b><p style="font-size:12px">'+top.map(([k,n])=>esc2(INAME[k]||k)+' ×'+n.toLocaleString()).join(', ')+'</p></div>'+
   '<div class="dv-card" style="margin-top:10px"><b>World Market</b><p class="dv-mut">'+e.offers+' open offers. Last trades: '+Object.entries(e.last).sort((a,b)=>(b[1].t||0)-(a[1].t||0)).slice(0,20).map(([k,v])=>esc2(INAME[k]||k)+' '+v.p+'g ('+ago(v.t)+')').join(' · ')+'</p></div>'}
 function render(){const tabs=[['bugs','🐞 Bug reports'],['deaths','💀 Deaths'],['players','👤 Players'],['news','📢 News & events'],['eco','💰 Economy']];
  let h='<div class="dv-row" style="flex-wrap:wrap;margin-bottom:8px">'+tabs.map(([k,n])=>'<button class="dv-b'+(T.view===k?' dv-tl dv-on':'')+'" data-adm="v:'+k+'">'+n+'</button>').join('')+'</div>';
  return h+(T.view==='bugs'?bugsView():T.view==='deaths'?deathsView():T.view==='players'?playersView():T.view==='news'?newsView():ecoView())}
 const gv=sel=>{const e=document.querySelector('#dvs '+sel);return e?e.value:''};
 document.addEventListener('input',e=>{if(S.tab!=='admin')return;{const t=e.target;if(t.dataset&&t.dataset.adqD!=null){T.df=t.value;const pos=t.selectionStart;API.draw();const n=document.querySelector('#dvs [data-adq-d]');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(_){/*quiet*/}}return}}const t=e.target;if(t.dataset&&t.dataset.adq){T.q=t.value;const pos=t.selectionStart;API.draw();const n=document.querySelector('#dvs [data-adq]');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(_){self.SQERR&&SQERR(_,'161-19')}}}},true);
 document.addEventListener('click',async e=>{if(S.tab!=='admin')return;const t=e.target.closest('[data-adm]');if(!t||!document.getElementById('dvs').contains(t))return;e.preventDefault();e.stopPropagation();
  const [a,b,c]=t.dataset.adm.split(':');
  try{if(a==='v'){T.view=b;API.draw()}
   else if(a==='bf'){T.bf=b;API.draw()}else if(a==='rbugs'){T.bugs=null;API.draw()}else if(a==='rdeaths'){T.deaths=null;API.draw()}
   else if(a==='shot'){T.shot=T.shot===b?null:b;const r=T.bugs&&T.bugs[b];if(T.shot&&r&&!r.shot&&r.hs)loadShot(b);API.draw()}
   else if(a==='bolder'){loadBugs(true)}
   else if(a==='ecogo'){T.ecoAsk=1;loadEco()}
   else if(a==='st'){await D().set(ref('bugs/'+b+'/st'),c||null);T.bugs[b].st=c||undefined;toast(c?'Marked '+c+'.':'Reopened.');API.draw()}
   else if(a==='rep'){T.repOpen=T.repOpen===b?null:b;API.draw();setTimeout(()=>{const x=document.querySelector('#dvs [data-rpt]');if(x)x.focus()},50)}
   else if(a==='repsend'){const bug=T.bugs[b];const m=gv('[data-rpt]').trim();if(!m){toast('Write a reply first.');return}T.repOpen=null;
    await D().set(ref('bugs/'+b+'/re'),m.slice(0,500));if(bug.u)await D().set(ref('gifts/'+bug.u+'/r'+Date.now().toString(36)),{m:('About your bug report (“'+String(bug.what||'').slice(0,60)+'”): '+m).slice(0,500),t:Date.now(),f:uid()});bug.re=m;toast('Reply sent.');API.draw()}
   else if(a==='go'){const i=(T.bugs[b]||{}).info||{};SQSUITE.close();try{if(i.region&&i.region!=='hollow'&&window.SQTEST)SQTEST.goIsland(i.region);setTimeout(()=>{P.x=+i.x;P.y=+i.y},i.region&&i.region!=='hollow'?1500:0)}catch(e2){self.SQERR&&SQERR(e2,'161-20')}toast('Moved to where it was reported.')}
   else if(a==='pl'){T.view='players';if(!T.lb)await loadLb();loadPlayer(b)}
   else if(a==='take'){const k=gv('[data-fx="k"]'),n=Math.max(1,Math.min(1e8,+gv('[data-fx="n"]')||1));await sendFix({op:'take',k,n});toast('Queued: take away '+n+' '+(k==='gold'?'gold':INAME[k]||k)+'.')}
   else if(a==='home'){API.arm('fxhome',async()=>{try{await sendFix({op:'home'});toast('Queued: back to the start of Hollow.')}catch(e3){fail(e3)}});return}
   else if(a==='restore'){const k=t.dataset.adm.slice(8);API.arm('fxr'+k,async()=>{try{await sendFix({op:'restore',b:k});toast('Queued: restore that backup.')}catch(e3){fail(e3)}});return}
   else if(a==='gift'){const k=gv('[data-gf="k"]'),n=Math.max(1,Math.min(1e6,gv('[data-gf="n"]')|0)),g=Math.max(0,Math.min(1e8,gv('[data-gf="g"]')|0)),m=gv('[data-gf="m"]').slice(0,500);
    if(!k&&!g&&!m){toast('Pick an item, some gold or write a message.');return}const o={t:Date.now(),f:uid()};if(k){o.k=k;o.n=n}if(g)o.g=g;if(m)o.m=m;
    await D().set(ref('gifts/'+T.pl+'/g'+Date.now().toString(36)),o);toast('Gift sent to '+nameOf(T.pl)+'.')}
   else if(a==='news'){const m=gv('[data-nw="m"]').trim().slice(0,300),h=Math.max(1,Math.min(720,+gv('[data-nw="h"]')||24));if(!m){toast('Write the announcement first.');return}T.newsV={m,t:Date.now(),until:Date.now()+h*3600000};await D().set(ref('news'),T.newsV);toast('Posted.');API.draw()}
   else if(a==='newsoff'){await D().set(ref('news'),null);T.newsV={};toast('Taken down.');API.draw()}
   else if(a==='ev'){const n=gv('[data-ev="n"]').trim().slice(0,30)||'Bonus XP',xp=Math.max(1.1,Math.min(5,+gv('[data-ev="xp"]')||2)),h=Math.max(1,Math.min(720,+gv('[data-ev="h"]')||48));T.evV={n,xp:Math.round(xp*10)/10,t:Date.now(),until:Date.now()+h*3600000};await D().set(ref('events'),T.evV);toast('Event started.');API.draw()}
   else if(a==='evoff'){await D().set(ref('events'),null);T.evV={};toast('Event stopped.');API.draw()}
   else if(a==='reco'){T.eco=null;T.ecoAsk=1;loadEco()}}catch(e2){fail(e2)}},true);
 SQSUITE.addTab('admin','Admin',{render})})();
