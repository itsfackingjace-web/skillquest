// Nov 29 (Jace): the Elder Tree on Briarwood gives "A Woodcutter's Tale" once every main-line quest is done (logs of every wood, three
// sick roots to water, three blighted roots to beat on the Shattered Expanse). Finishing it heals the tree, puts a leaf by your name and
// lets you chop the tree while you're away: the best log your level and axe allow, at a tenth of the hands-on XP an hour and a
// twentieth of the logs, until you move, press another button or get too hungry. The logs don't count for daily challenges.
module.exports={name:'A Woodcutter\'s Tale and chopping the Elder Tree',async run(p,t){
 const go=rg=>p.evaluate(async rg=>{const w=ms=>new Promise(r=>setTimeout(r,ms));routeOpen=()=>true;routeGo(rg);const e0=Date.now();
  while(Date.now()-e0<40000&&!(curRegion()===rg&&!TRAVEL49))await w(200);await w(300);return curRegion()},rg);
 const atTree=`const R=SCENE.room,it=R.items.find(i=>i.t==='lm'&&i.k==='elder');en=[];P.x=it.x*16+24;P.y=(it.y+it.h)*16+6;face=[0,-1];`;
 t.eq(await go('briarwood'),'briarwood','sailed to Briarwood');
 // before the main line is done: the tree won't have it
 const a=await p.evaluate(new Function(`return(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));${atTree}await w(300);const o={};
  o.word=SQWORDS.hitWord();o.sick=!SQELDER.healed();attack();await w(200);o.afk=!!SQELDER.afk;o.said=msg;talk();await w(200);o.locked=/Elder Rowan has nothing left/.test(pbd.innerText);o.noAccept=!pbd.querySelector('[data-elt="acc"]');closePanel();
  o.log=SQQUESTS().some(e=>e.id==='e:elder');
  // every main-line quest done
  for(const q of QS)QDONE.add(q.n);Q.i=QS.length;talk();await w(200);pbd.querySelector('[data-elt="acc"]').click();await w(100);o.st=SQELDER.state.st;
  o.root=!!R.items.find(i=>i.t==='eroot');for(const k of SQELDER.LOGS)inv[k]=1;inv.voidlog=0;pbd.querySelector('[data-elt="logs"]').click();await w(100);
  o.lg=SQELDER.state.lg;o.left=SQELDER.LOGS.map(k=>inv[k]|0).join(',');inv.voidlog=2;pbd.querySelector('[data-elt="logs"]').click();await w(100);o.lg2=SQELDER.state.lg;o.void=inv.voidlog;
  o.noDone=!pbd.querySelector('[data-elt="done"]');closePanel();
  // the sick root here: no can, then a can in the bag
  const rt=R.items.find(i=>i.t==='eroot');inv.eq_can=0;TL.can=0;P.x=rt.x*16+8;P.y=rt.y*16+24;face=[0,-1];await w(200);o.rw=SQWORDS.useWord();talk();await w(100);o.dry=SQELDER.state.wr;
  inv.eq_can=1;talk();await w(100);o.wr=SQELDER.state.wr;o.rw2=SQWORDS.useWord();
  const e=SQQUESTS().find(e=>e.id==='e:elder');o.step=e&&e.step;o.err=SQERR.list().filter(l=>/30[01]-/.test(l));return o})()`));
 t.eq(a.word,'CHOP','HIT says CHOP facing the Elder Tree');t(a.sick,'the tree is sick before the quest');t(!a.afk,'no chopping before the quest');t(/Elder Rowan/.test(a.said),'the tree says to finish Elder Rowan\'s quests');
 t(a.locked&&a.noAccept,'its screen has no quest yet');t(!a.log,'not in the quest log yet');t.eq(a.st,1,'accepted once every main quest is done');t(a.root,'the sick root shows up on Briarwood');
 t.eq(a.lg,31,'five logs given (no void log yet)');t.eq(a.left,'0,0,0,0,0,0','one of each taken');t.eq(a.lg2,63,'then the void log');t.eq(a.void,1,'only one void log taken');t(a.noDone,'not done yet');
 t.eq(a.rw,'WATER','TALK says WATER at the sick root');t.eq(a.dry,0,'no watering without a can');t.eq(a.wr,1,'watered with a can in the bag');t.eq(a.rw2,'LOOK','then LOOK');
 t(/sick root on the Ashfall Coast/.test(a.step||''),'the tracker sends you to the next root ('+a.step+')');t.eq(a.err,[],'no errors');
 // the blighted roots
 t.eq(await go('shattered'),'shattered','sailed to the Shattered Expanse');
 const b=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const o={};SQELDER.state={...SQELDER.state,wr:7};const R=SCENE.room,s=SQELDER.spotFor(R,SQELDER.BLIGHT[1]);
  P.x=s.x*16+8;P.y=s.y*16+60;await w(600);const n=en.find(n=>n.broot&&n.bi===1&&!n.dead);o.spawn=!!n;if(!n)return o;o.hp=n.mhp;const x0=n.x,y0=n.y;n.kx=40;await w(400);o.still=n.x===x0&&n.y===y0;
  o.mine=!!n._solo;killEnemy(n);await w(400);o.br=SQELDER.state.br;await w(500);o.again=en.some(m=>m.broot&&m.bi===1&&!m.dead);
  SQELDER.state={...SQELDER.state,br:7};await w(300);o.none=!en.some(m=>m.broot&&!m.dead);o.err=SQERR.list().filter(l=>/30[01]-/.test(l));return o});
 t(b.spawn,'a blighted root comes up by the spire');t.eq(b.hp,800,'800 health');t(b.still,'it stays where it is');t(b.mine,'only you see it');t.eq(b.br,2,'beating it counts');
 t(!b.again,'a beaten root doesn\'t come back');t(b.none,'none once all three are beaten');t.eq(b.err,[],'no errors');
 // done: the tree heals; chopping it
 t.eq(await go('briarwood'),'briarwood','back to Briarwood');
 const c=await p.evaluate(new Function(`return(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));${atTree}await w(300);const o={};
  TL.axe=9;talk();await w(200);pbd.querySelector('[data-elt="done"]').click();await w(200);o.st=SQELDER.state.st;o.healed=SQELDER.healed();o.leaf=gearCH().el;o.rates=/an hour/.test(pbd.innerText);closePanel();
  o.done=(SQQUESTS().find(e=>e.id==='e:elder')||{}).st;
  // Woodcutting 99, meteorite axe, no perks: void logs. Hands-on: 10 chops of 0.7525 s, 4 logs and 400 XP a tree
  XPS[1]=Math.max(XPS[1],XT[99]||13034431);TL.axe=9;hunger=100;await w(100);const r=SQELDER.rates();o.r=[r.log,Math.round(r.hand.xp),Math.round(r.afk.xp),Math.round(r.hand.logs),Math.round(r.afk.logs)];
  TL.axe=6;o.mith=SQELDER.best().log;TL.axe=9;
  // daily challenge: chop 100 logs
  SQDAILY.state={d:SQDAILY.today(),q:[{t:'wc',n:100,p:0,c:0}],s:0,l:''};
  attack();await w(100);const A=SQELDER.afk;o.afk=!!A;o.ak=SQACT();o.ea=gearCH().ea;if(!A)return o;
  for(let i=0;i<4;i++){attack();await w(150)}o.heldHit=!!SQELDER.afk;// a held HIT (touch, Space, R2) repeats it
  const v0=inv.voidlog|0,x0=XPS[1];for(let i=0;i<3;i++){A.la=.9999;await w(900)}o.logs=(inv.voidlog|0)-v0;o.xp=XPS[1]-x0;o.daily=SQDAILY.state.q[0].p;
  eat();await w(200);o.afterEat=!!SQELDER.afk;
  attack();await w(200);o.afterHit=!!SQELDER.afk;attack();await w(300);o.again=!!SQELDER.afk;P.x+=5;await w(200);o.afterMove=!!SQELDER.afk;P.x-=5;await w(100);
  attack();await w(300);hunger=0;await w(300);o.afterHunger=!!SQELDER.afk;hunger=0;attack();await w(300);o.hungryStart=!!SQELDER.afk;
  // a hands-on gain does count (the test can see counting)
  hunger=100;const d0=SQDAILY.state.q[0].p;addXp(1,10);inv.wood=(inv.wood|0)+1;await w(200);o.control=SQDAILY.state.q[0].p-d0;
  o.err=SQERR.list().filter(l=>/30[01]-/.test(l));return o})()`));
 t.eq(c.st,2,'quest complete');t(c.healed,'the tree is healed');t.eq(c.leaf,1,'a leaf by your name');t(c.rates,'its screen shows what chopping it gives');t.eq(c.done,'done','done in the quest log');
 t.eq(c.r,['voidlog',191362,19136,1914,96],'void logs: a tenth of the XP and a twentieth of the logs an hour');t.eq(c.mith,'yewlog','a mithril axe gets yew logs, not void');
 t(c.afk,'CHOP starts chopping');t.eq(c.ak,0,'no skilling look sent (061 reads 0-9: a 10 showed as crafting)');t.eq(c.ea,9,'with your axe');
 t.eq(c.logs,3,'a void log each payout');t.eq(c.xp,600,'200 XP with each (19,136 XP an hour / 96 logs)');t.eq(c.daily,0,'the logs don\'t count for a daily challenge');
 t(c.heldHit,'a held HIT doesn\'t stop it');t(c.afterEat,'EAT keeps you chopping');t(!c.afterHit,'pressing HIT again stops it');t(c.again,'and starts it again');
 t(!c.afterMove,'moving stops it');t(!c.afterHunger,'0 hunger stops it');t(!c.hungryStart,'too hungry to start');t(c.control>0,'a hands-on log does count ('+c.control+')');t.eq(c.err,[],'no errors')}};
