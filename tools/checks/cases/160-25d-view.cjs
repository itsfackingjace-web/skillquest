// 294: the 2.5D view (test build). Off by default; with the device flag on, the world is drawn in 3D, sprites become
// standing cards, name tags follow the 3D picture, F2 goes back to 2D, and interiors (SCENE) stay 2D.
module.exports={name:'2.5D view: off by default, draws the world in 3D when allowed, F2 and scenes go back to 2D',
 init:()=>{try{if(window.__uid==='ann')localStorage.setItem('sq_25d','1')}catch(e){}},
 players:2,
 async run([a,b],t){
  // bob never turned it on: plain 2D, three.js never loaded
  const off=await b.evaluate(async()=>{await new Promise(r=>setTimeout(r,500));return SQ25D.state()});
  t(!off.want&&!off.loaded&&off.frames===0,'the 2.5D view ran for a player who never allowed it: '+JSON.stringify(off));
  // ann: loads, draws cards
  await a.waitForTimeout(2500);
  const on=await a.evaluate(()=>({st:SQ25D.state(),on:SQ25D.on()}));
  t(on.on&&on.st.loaded&&!on.st.failed,'the 2.5D view did not start: '+JSON.stringify(on.st));
  t(on.st.frames>5,'no 2.5D frames were drawn');t(on.st.cards>10,'too few standing sprites ('+on.st.cards+')');
  t(on.st.voxels>0&&on.st.voxKeys>0,'no trees or rocks were turned into 3D models: '+JSON.stringify(on.st));
  t(on.st.figN>=1&&on.st.figs>=1,'no people were drawn as 3D figures: '+JSON.stringify(on.st));
  t(on.st.boxes>0,'no building was folded into a 3D box');
  // tilting the camera changes the size of the ground layer: every texture must follow (no WebGL errors, Dec 1 evening)
  const tilt=await a.evaluate(async()=>{SQ25D.glErrors();const out=[];for(const v of[30,76,52]){SQ25D.pitch(v);await new Promise(r=>setTimeout(r,250));out.push(...SQ25D.glErrors())}return out});
  t(!tilt.length,'changing the camera tilt made WebGL errors (the ground stops updating): '+tilt);
  // aiming: a point drawn on screen, turned back into the world, is the same point
  const aim=await a.evaluate(()=>{const tx=P.x+40,ty=P.y-24,q=SQW2S(tx,ty,10),w=SQ25D.aimAt(q.x,q.y);return{tx,ty,w}});
  t(aim.w&&Math.abs(aim.w.x-aim.tx)<1.5&&Math.abs(aim.w.y-aim.ty)<1.5,'aiming does not find the point under the pointer: '+JSON.stringify(aim));
  // bob next to ann: his name tag is placed by the 3D projection, near where his sprite is drawn
  await b.evaluate(()=>{P.x+=40;P.y-=24});await a.waitForTimeout(2200);
  const tag=await a.evaluate(()=>{const M=window.SQMP,r=[...M.players.values()][0];if(!r)return null;const p=M.T&&M.T.transformPoint({x:r.x,y:r.y-27}),q=SQW2SUP(r.x,r.y-27),f=SQW2S(r.x,r.y);return{p,q,f}});
  t(tag&&tag.q&&Math.abs(tag.p.x-tag.q.x)<1&&Math.abs(tag.p.y-tag.q.y)<1,'name tags do not use the 3D projection: '+JSON.stringify(tag));
  // ...and sit above the head, not on the ground north of the feet (Dec 1 evening): higher on screen than the feet, at every tilt
  t(tag&&tag.p.y<tag.f.y-15,'the name tag is not above the character: '+JSON.stringify(tag));
  // effects drawn above a character (name-plates, "!", damage numbers) go on that character's standing plane, the same place
  // as his name tag; effects on the ground stay on the ground (Dec 1 evening: text stood up while its arrow lay flat)
  const sf=await a.evaluate(()=>{const r=[...SQMP.players.values()][0];const s=SQ25D.surf(r.x,r.y-27),q=SQW2SUP(r.x,r.y-27),p=s.m&&s.m.transformPoint({x:r.x,y:r.y-27}),gd=[[0,6],[0,60],[90,90],[-90,90],[120,0]].map(([dx,dy])=>SQ25D.surf(r.x+dx,r.y+dy).char);return{c:s.char,p:p&&{x:p.x,y:p.y},q,g:gd.every(v=>v)}});
  t(sf.c&&!sf.g,'effects above a head and on the ground are not told apart: '+JSON.stringify(sf));
  t(sf.p&&sf.q&&Math.abs(sf.p.x-sf.q.x)<1&&Math.abs(sf.p.y-sf.q.y)<1,'an effect above a character is not drawn where his name tag is: '+JSON.stringify(sf));
  // houses are real boxes with a gable roof, not pictures bent into boxes (Dec 1 night), and their lit windows sit on the wall
  const wl=await a.evaluate(()=>{const w=SQ25D.walls(),c=SQ25D.cards().filter(c=>c.bld).length,f=w[0]&&SQ25D.surf((w[0].x0+w[0].x1)/2,w[0].base-17,true);
   const m=f&&f.m,o=m&&m.transformPoint({x:(w[0].x0+w[0].x1)/2,y:w[0].base-17}),q=w[0]&&SQW2S((w[0].x0+w[0].x1)/2,w[0].base+.6,w[0].b+17);return{n:w.length,c,o:o&&{x:o.x,y:o.y},q}});
  t(wl.n>0&&wl.n===wl.c,'town buildings were not made into 3D houses: '+JSON.stringify(wl));
  t(wl.o&&wl.q&&Math.abs(wl.o.x-wl.q.x)<1&&Math.abs(wl.o.y-wl.q.y)<1,'a window light is not drawn on the house wall: '+JSON.stringify(wl));
  // phones: Options has a switch on a device where the test view is allowed
  t(await a.evaluate(()=>optionsHTML().includes('sq25opt')),'Options has no 2.5D switch for phones');
  // something drawn on the overlay level with the camera (the wandering trader far to the south) is left out, not blown up to fill
  // the screen (Dec 2: the village went all brown at some spots)
  const huge=await a.evaluate(async()=>{const C=CanvasRenderingContext2D.prototype,o=C.fillRect,cv=g.canvas;let n=0;const T0=TRADER;
   const cm=SQ25D.r3().cam.position;TRADER=Object.assign({},T0||{},{x:Math.floor(P.x/16),y:Math.round((cm.z+cm.y)/16)});C.fillRect=function(x,y,w,h){if(this.canvas===cv){const m=this.getTransform();if(Math.abs(m.a*w)*Math.abs(m.d*h)>W*H*4)n++}return o.apply(this,arguments)};
   await new Promise(r=>setTimeout(r,300));C.fillRect=o;TRADER=T0;return n});
  t(huge===0,'an overlay drawing behind the camera covered the screen ('+huge+' huge rects)');
  // F2: back to 2D (and nothing projected any more)
  await a.keyboard.press('F2');await a.waitForTimeout(400);
  const f2=await a.evaluate(()=>({on:SQ25D.on(),w2s:SQW2S(P.x,P.y)}));
  t(!f2.on&&f2.w2s===null,'F2 did not switch back to 2D');
  await a.keyboard.press('F2');await a.waitForTimeout(400);
  // a scene (house, dungeon) stays 2D
  const sc=await a.evaluate(()=>{const s=SCENE;SCENE={id:'check'};const on=SQ25D.on();SCENE=s;return on});// set and put back before any frame runs
  t(!sc,'the 2.5D view stayed on inside a scene');
  // walking still works with the view on
  const mv=await a.evaluate(async()=>{const x0=P.x,y0=P.y;K.s=1;await new Promise(r=>setTimeout(r,600));K.s=0;return Math.hypot(P.x-x0,P.y-y0)});
  t(mv>4,'could not walk with the 2.5D view on')}};
