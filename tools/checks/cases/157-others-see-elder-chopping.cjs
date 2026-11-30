// Nov 29 (Jace: "other players show the crafting animation at the eldertree rather than chopping"): chopping the Elder Tree went out as
// presence ak 10, which 061 reads as 0-9, so others drew 9 (crafting). It now rides on the look (gearCH ea = the axe's tier) and others
// draw the axe swinging in your hands.
module.exports={name:'others see you chop the Elder Tree (not craft)',players:2,async run([A,B],t){
 const W=ms=>A.waitForTimeout(ms);
 const go=pg=>pg.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));try{if(pnOpen)closePanel()}catch(e){/*quiet*/}routeOpen=()=>true;routeGo('briarwood');const e0=Date.now();
  while(Date.now()-e0<40000&&!(curRegion()==='briarwood'&&!TRAVEL49))await w(200);await w(300);return curRegion()});
 const [ra,rb]=await Promise.all([go(A),go(B)]);t.eq([ra,rb],['briarwood','briarwood'],'both on Briarwood');
 const ida=await A.evaluate(()=>SQMP.user.uid);
 await A.evaluate(()=>{for(const q of QS)QDONE.add(q.n);Q.i=QS.length;SQELDER.state={st:2,lg:63,wr:7,br:7};const R=SCENE.room,it=R.items.find(i=>i.t==='lm'&&i.k==='elder');en=[];
  P.x=it.x*16+24;P.y=(it.y+it.h)*16+6;face=[0,-1];XPS[1]=Math.max(XPS[1],XT[99]||13034431);TL.axe=9;hunger=100});
 await B.evaluate(p=>{P.x=p.x+30;P.y=p.y+20;en=[];window.__ax=[];const d=drawToolLine;drawToolLine=function(k,a,hx,hy,tier){window.__ax.push([k,tier,Math.round(hx),Math.round(hy)]);return d.apply(this,arguments)}},await A.evaluate(()=>({x:P.x,y:P.y})));
 await W(600);await A.evaluate(()=>attack());
 let seen=null;for(let i=0;i<40;i++){seen=await B.evaluate(u=>{const r=SQMP.players.get(u);return r?{ak:r.ak|0,ea:r.ch&&r.ch.ea,leaf:r.ch&&r.ch.el,axes:window.__ax.filter(a=>a[0]==='axe').length}:null},ida);if(seen&&seen.ea&&seen.axes)break;await W(300)}
 t(await A.evaluate(()=>!!SQELDER.afk),'Ann is chopping the Elder Tree');
 t(!!seen,'Bob sees Ann');if(!seen)return;
 t.eq(seen.ak,0,'no skilling animation for Ann (9 was crafting)');t.eq(seen.ea,9,'Ann\'s look says she\'s chopping, with a meteorite axe');t.eq(seen.leaf,1,'and has the leaf');t(seen.axes>0,'Bob draws an axe swinging in Ann\'s hands');
 // she stops: no more swinging
 await A.evaluate(()=>{P.x+=8});let ea=1;for(let i=0;i<30;i++){ea=await B.evaluate(u=>{const r=SQMP.players.get(u);return r&&r.ch&&r.ch.ea},ida);if(!ea)break;await W(300)}
 t(!ea,'when Ann stops, Bob stops seeing her chop')}};
