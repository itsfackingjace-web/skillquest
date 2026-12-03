// ---- 302. 2.5D view (test build, off for everyone) ----
// Draws the outdoor world as a tilted 3D diorama instead of a flat map, without touching how the game plays:
// movement, collision, saves and multiplayer are unchanged; only the picture of the world is different.
//
// How: for one frame, the 2D context `g` is pointed at off-screen layers (own properties on `g` that forward every call),
// and NEWDRAW runs exactly as usual from a wider "virtual camera" (camX/camY/Z lent for the call):
//   - everything drawn before the y-sorted list (terrain chunks, GROUNDHOOK: bridges, fields, tall grass) -> the ground layer
//   - each entry of the y-sorted list (trees, rocks, fires, monsters, you, every LHOOK drawer: buildings, NPCs, other players)
//     -> drawn on a scratch canvas, its bounds tracked from the drawing calls, then copied into a sprite sheet
//   - everything after the list (fireflies, later NEWDRAW steps: projectiles, numbers) -> the overlay layer
// three.js (vendor/three-r160.module.js, loaded only when the view is on) then shows the ground as a floor, each sprite as a
// standing card at its foot line (the part drawn below the feet, e.g. its painted shadow, folds flat onto the floor), and the
// overlay on top. The result is drawn back into the normal canvas, so night tint, weather and the HUD still draw over it.
// Islands (region rooms) are 3D too; other scenes (interiors, dungeons) stay 2D.
// Turn on: open the game with ?view=25d (remembered on this device, key sq_25d); ?view=2d turns it off for good.
// While it's allowed: F2 (or Options > 2.5D view on a phone) switches 2D / 2.5D. window.SQ25D = {on, toggle, state} for testing.
(()=>{
 const FLAG='sq_25d';
 try{const q=new URLSearchParams(location.search).get('view');
  if(q==='25d')localStorage.setItem(FLAG,'1');else if(q==='2d')localStorage.removeItem(FLAG);
  if(q){const u=new URL(location.href);u.searchParams.delete('view');history.replaceState(null,'',u.pathname+u.search+u.hash)}}catch(e){self.SQERR&&SQERR(e,'294-1')}
 const allowed=()=>{try{return localStorage.getItem(FLAG)==='1'}catch(e){return false}};
 let want=allowed(),THREE=null,loading=false,failed='',R3=null;
 const ST={pitch:45,frames:0,cards:0,overflow:0,ms:0,zv:0,big:0,lost:0};

 /* ---------- pointing g at another canvas for a moment ---------- */
 const PROTO=CanvasRenderingContext2D.prototype,NAMES=Object.getOwnPropertyNames(PROTO).filter(k=>k!=='constructor'&&k!=='canvas');
 const METH=NAMES.filter(k=>typeof Object.getOwnPropertyDescriptor(PROTO,k).value==='function');
 const ACC=NAMES.filter(k=>{const d=Object.getOwnPropertyDescriptor(PROTO,k);return d.get&&d.set});
 let tgt=null,track=false,bb=null,pts=[],unknown=false,OX=0,OY=0,hud=false,stk=[],dirty=false;// OX/OY: where the target canvas sits on the virtual screen
 const grow=(m,x,y)=>{const X=m.a*x+m.c*y+m.e,Y=m.b*x+m.d*y+m.f;if(X<bb[0])bb[0]=X;if(Y<bb[1])bb[1]=Y;if(X>bb[2])bb[2]=X;if(Y>bb[3])bb[3]=Y};
 const box=(x,y,w,h,pad)=>{const m=tgt.getTransform();pad=pad||0;grow(m,x-pad,y-pad);grow(m,x+w+pad,y-pad);grow(m,x-pad,y+h+pad);grow(m,x+w+pad,y+h+pad)};
 const SPECIAL={
  fillRect:(x,y,w,h)=>{if(track)box(x,y,w,h);tgt.fillRect(x,y,w,h)},
  strokeRect:(x,y,w,h)=>{if(track)box(x,y,w,h,tgt.lineWidth);tgt.strokeRect(x,y,w,h)},
  drawImage:(...a)=>{if(track){const im=a[0],n=a.length;if(n===3)box(a[1],a[2],im.width||im.naturalWidth||0,im.height||im.naturalHeight||0);else if(n===5)box(a[1],a[2],a[3],a[4]);else box(a[5],a[6],a[7],a[8])}tgt.drawImage(...a)},
  fillText:(s,x,y,mw)=>{if(track){const w=tgt.measureText(s).width,fs=parseFloat((tgt.font.match(/(\d+(\.\d+)?)px/)||[0,12])[1]),al=tgt.textAlign;const x0=al==='center'?x-w/2:al==='right'||al==='end'?x-w:x;box(x0,y-fs*1.2,w,fs*1.7,2)}mw===undefined?tgt.fillText(s,x,y):tgt.fillText(s,x,y,mw)},
  strokeText:(s,x,y,mw)=>{if(track){const w=tgt.measureText(s).width,fs=parseFloat((tgt.font.match(/(\d+(\.\d+)?)px/)||[0,12])[1]);box(x-w,y-fs*1.2,w*2,fs*1.7,tgt.lineWidth)}mw===undefined?tgt.strokeText(s,x,y):tgt.strokeText(s,x,y,mw)},
  beginPath:()=>{pts.length=0;tgt.beginPath()},
  moveTo:(x,y)=>{pts.push(x,y,0);tgt.moveTo(x,y)},lineTo:(x,y)=>{pts.push(x,y,0);tgt.lineTo(x,y)},
  rect:(x,y,w,h)=>{pts.push(x,y,0,x+w,y+h,0);tgt.rect(x,y,w,h)},
  roundRect:(x,y,w,h,r)=>{pts.push(x,y,0,x+w,y+h,0);tgt.roundRect(x,y,w,h,r)},
  arc:(x,y,r,a,b,cc)=>{pts.push(x,y,Math.abs(r));tgt.arc(x,y,r,a,b,cc)},
  ellipse:(x,y,rx,ry,rot,a,b,cc)=>{pts.push(x,y,Math.max(Math.abs(rx),Math.abs(ry)));tgt.ellipse(x,y,rx,ry,rot,a,b,cc)},
  arcTo:(x1,y1,x2,y2,r)=>{pts.push(x1,y1,r,x2,y2,r);tgt.arcTo(x1,y1,x2,y2,r)},
  quadraticCurveTo:(a,b,x,y)=>{pts.push(a,b,0,x,y,0);tgt.quadraticCurveTo(a,b,x,y)},
  bezierCurveTo:(a,b,c,d,x,y)=>{pts.push(a,b,0,c,d,0,x,y,0);tgt.bezierCurveTo(a,b,c,d,x,y)},
  fill:(...a)=>{if(track){if(a[0]&&typeof a[0]==='object')unknown=true;else pathBox(0)}tgt.fill(...a)},
  stroke:(...a)=>{if(track){if(a[0]&&typeof a[0]==='object')unknown=true;else pathBox(tgt.lineWidth)}tgt.stroke(...a)},
  setTransform:(...a)=>{const m=a.length===1&&a[0]&&typeof a[0]==='object'?a[0]:{a:a[0],b:a[1],c:a[2],d:a[3],e:a[4],f:a[5]};
   if(hud){if(isWorld(m)){if(tgt!==LH){sync(tgt,LH);point(LH)}LH.setTransform(VC.zv,0,0,VC.zv,-VC.x*VC.zv,-VC.y*VC.zv);dirty=true;return}if(tgt===LH){flushLH();point(REAL)}}
   tgt.setTransform(m.a,m.b,m.c,m.d,m.e-OX,m.f-OY)},
  save:()=>{if(hud)stk.push(tgt);tgt.save()},
  restore:()=>{if(hud){const t=stk.pop();if(t&&t!==tgt){if(tgt===LH)flushLH();point(t)}}tgt.restore()},
  resetTransform:()=>tgt.setTransform(1,0,0,1,-OX,-OY),
  getTransform:()=>{const m=tgt.getTransform();m.e+=OX;m.f+=OY;return m},
  putImageData:(im,x,y,...r)=>{x-=OX;y-=OY;if(track){if(x<bb[0])bb[0]=x;if(y<bb[1])bb[1]=y;if(x+im.width>bb[2])bb[2]=x+im.width;if(y+im.height>bb[3])bb[3]=y+im.height}tgt.putImageData(im,x,y,...r)}};
 // World effects (the overlay drawn after the y-sorted list, and HUD steps drawing in world pixels) are not drawn onto a layer:
 // each drawing call goes straight to the screen, with the local perspective of the surface it belongs to: the standing card of
 // the character it's above (name-plates, "!", damage numbers, arrows and their labels), or the ground. A shape and its text
 // stay together (Dec 1 evening: text stood up while its arrow/box lay flat, so labels drifted). Overlay calls wait for the camera.
 const DRAW=['fillRect','strokeRect','drawImage','fillText','strokeText','fill','stroke'],PATH=['beginPath','moveTo','lineTo','rect','roundRect','arc','ellipse','arcTo','quadraticCurveTo','bezierCurveTo','closePath'];
 const STY2=['globalAlpha','globalCompositeOperation','fillStyle','strokeStyle','lineWidth','font','textAlign','textBaseline','lineCap','lineJoin','miterLimit','shadowBlur','shadowColor','shadowOffsetX','shadowOffsetY'];
 let PR=[],DEF=[],TRACE=null;
 const toWorld=m=>{const z=VC.zv;return new DOMMatrix([m.a/z,m.b/z,m.c/z,m.d/z,m.e/z+VC.x,m.f/z+VC.y])};
 const wpt=(U,x,y)=>[U.a*x+U.c*y+U.e,U.b*x+U.d*y+U.f];
 // A picture drawn on the overlay that isn't above someone's head (Hollow's chess and card tables, notice boards: drawn by
 // NEWDRAW steps after the sorted list) becomes its own standing card at its bottom edge, so a roof in front hides it and
 // it isn't laid flat on the grass (Dec 2: tables lay like mats and showed through house roofs). Rects drawn over it right
 // after (the chess board's squares) join it, a hair in front.
 let PROP=null;
 function propCall(k,a){if(tgt!==LO||(k!=='drawImage'&&k!=='fillRect'&&k!=='strokeRect'))return false;const U=toWorld(tgt.getTransform()),n=a.length;let r;
  if(k==='drawImage'){const im=a[0],[x,y,w,h]=n===3?[a[1],a[2],im.width||0,im.height||0]:n===5?a.slice(1,5):a.slice(5,9);const p0=wpt(U,x,y),p1=wpt(U,x+w,y+h);r=[Math.min(p0[0],p1[0]),Math.min(p0[1],p1[1]),Math.max(p0[0],p1[0]),Math.max(p0[1],p1[1])];
   if(r[3]-r[1]<8||r[3]-r[1]>96||r[2]-r[0]>128||charAt((r[0]+r[2])/2,(r[1]+r[3])/2)){PROP=null;return false}PROP={r,n:0}}
  else{if(!PROP)return false;const c=wpt(U,a[0]+a[2]/2,a[1]+a[3]/2);if(c[0]<PROP.r[0]||c[0]>PROP.r[2]||c[1]<PROP.r[1]||c[1]>PROP.r[3])return false;r=PROP.r}
  const e=[r[3]+.02*(PROP.n++),4,null,'prop'],st=tgt;beginEntry(e);try{SPECIAL0[k](...a)}catch(er){self.SQERR&&SQERR(er,'294-p')}finally{endEntry();point(st)}return true}
 const inView=(x,y)=>VC&&x>VC.x-96&&x<VC.x+VC.w+96&&y>VC.y-96&&y<VC.y+VC.h+160;
 function dfl(k,a){const U=toWorld(tgt.getTransform());let A;
  if(k==='fillRect'||k==='strokeRect')A=wpt(U,a[0]+a[2]/2,a[1]+a[3]/2);
  else if(k==='drawImage'){const n=a.length,im=a[0];A=n===3?wpt(U,a[1]+(im.width||0)/2,a[2]+(im.height||0)/2):n===5?wpt(U,a[1]+a[3]/2,a[2]+a[4]/2):wpt(U,a[5]+a[7]/2,a[6]+a[8]/2)}
  else if(k==='fillText'||k==='strokeText')A=wpt(U,a[1],a[2]);
  else{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const[op,ar,Uo]of PR)for(let i=0;i+1<ar.length&&i<6;i+=2){if(typeof ar[i]!=='number')continue;const w=wpt(Uo,ar[i],ar[i+1]);if(w[0]<x0)x0=w[0];if(w[0]>x1)x1=w[0];if(w[1]<y0)y0=w[1];if(w[1]>y1)y1=w[1]}
   A=x1>=x0?[(x0+x1)/2,(y0+y1)/2]:wpt(U,0,0)}
  if(TRACE)TRACE.push({k,o:tgt===LO,x:A[0],y:A[1],c:charAt(A[0],A[1]),s:k.endsWith('Text')?a[0]:'',a:a.slice(k==='drawImage'?1:0,k==='drawImage'?9:4).map(v=>typeof v==='number'?Math.round(v):0),f:String(tgt.fillStyle).slice(0,24)});
  // off-view drawing is left out: an anchor behind the camera projects to infinity (Dec 2: the wandering trader, drawn far to the
  // south, filled the whole screen brown at some spots in the village)
  if(!inView(A[0],A[1]))return;
  const st={};for(const n of STY2)st[n]=tgt[n];const pr=(k==='fill'||k==='stroke')?PR.slice():null;
  const lt=st.globalCompositeOperation==='lighter',job=()=>{const L=localAffine(A[0],A[1],lt);if(!(Math.abs(L.a)+Math.abs(L.d)<60))return;REAL.save();for(const n of STY2)REAL[n]=st[n];
   if(pr){REAL.beginPath();for(const[op,ar,Uo]of pr){REAL.setTransform(L.multiply(Uo));REAL[op](...ar)}}
   REAL.setTransform(L.multiply(U));REAL[k](...a);REAL.restore()};
  if(tgt===LO)DEF.push(job);else job()}
 // Text drawn by an entry (a shop sign, a name under an NPC) would be blurred at the sprite sheet's 1 texel per world pixel
 // (Dec 1: "WORLD MARKET" and "Market clerk" came out as smudges). It is drawn sharp after the picture, on that entry's own
 // surface: the front wall of a modelled building, else the entry's upright card.
 function entText(k,a){const m=tgt.getTransform();m.e+=OX;m.f+=OY;const U=toWorld(m),A=wpt(U,a[1],a[2]),e=curE,st={};if(!inView(A[0],A[1]))return;for(const n of STY2)st[n]=tgt[n];
  DEF.push(()=>{const c=cards.find(q=>q.e===e);let L;const wl=c&&c.bld&&wallAt(A[0],A[1]);
   if(wl)L=affineOf((x,y)=>proj(x,wl.base+.6,wl.b+(wl.base-y)),A[0],A[1]);else if(c&&c.ft!==undefined)L=affineOf((x,y)=>proj(x,c.ft,c.b+(c.ft-y)),A[0],A[1]);else L=localAffine(A[0],A[1]);
   REAL.save();for(const n of STY2)REAL[n]=st[n];REAL.setTransform(L.multiply(U));REAL[k](...a);REAL.restore()})}
 function pathBox(lw){if(!pts.length)return;const m=tgt.getTransform();for(let i=0;i<pts.length;i+=3){const r=pts[i+2]+lw;grow(m,pts[i]-r,pts[i+1]-r);grow(m,pts[i]+r,pts[i+1]+r)}}
 const REAL={};for(const k of METH)REAL[k]=(...a)=>PROTO[k].apply(g,a);
 for(const k of ACC){const d=Object.getOwnPropertyDescriptor(PROTO,k);Object.defineProperty(REAL,k,{get:()=>d.get.call(g),set:v=>d.set.call(g,v)})}
 const STY=['globalAlpha','globalCompositeOperation','fillStyle','strokeStyle','lineWidth','font','textAlign','textBaseline','imageSmoothingEnabled'];
 const sync=(a,b)=>{for(const k of STY)b[k]=a[k]};
 // the world transform 001's draw() uses (Z, camera): HUD steps that switch to it draw in world pixels
 const isWorld=m=>m.b===0&&m.c===0&&Math.abs(m.a-Z)<1e-6&&Math.abs(m.d-Z)<1e-6&&Math.abs(m.e+camX()*Z)<Z+1&&Math.abs(m.f+camY()*Z)<Z+1;
 for(const k of['fillText','strokeText']){const f=SPECIAL[k];SPECIAL[k]=(...a)=>{if(track&&curE&&tgt===SC){entText(k,a);return}return f(...a)}}
 // Overlay drawing inside a clip is a "cover" effect (tall grass redrawn over feet, 018's tgCover): in 3D the grass stands on
 // the ground already, and the clipped copy, stood up or laid flat, hid slimes and legs (Dec 2). It is left out.
 let LOD=0,LOCLIP=0;{const sv=SPECIAL.save,rs=SPECIAL.restore;SPECIAL.save=()=>{if(tgt===LO)LOD++;sv()};SPECIAL.restore=()=>{if(tgt===LO){LOD--;if(LOCLIP>LOD)LOCLIP=0}rs()};
  SPECIAL.clip=(...a)=>{if(tgt===LO||tgt===LH){if(tgt===LO)LOCLIP=LOD;return}tgt.clip(...a)}}
 const SPECIAL0={};for(const k of DRAW)SPECIAL0[k]=SPECIAL[k]||((...a)=>tgt[k](...a));
 for(const k of DRAW){const f=SPECIAL[k];SPECIAL[k]=(...a)=>{if(tgt===LO||tgt===LH){if(tgt===LO&&LOCLIP)return;if(propCall(k,a))return;if(k!=='fillRect'&&k!=='strokeRect')PROP=null;return dfl(k,a)}return f(...a)}}
 for(const k of PATH){const f=SPECIAL[k]||((...a)=>tgt[k](...a));SPECIAL[k]=(...a)=>{if(tgt===LO||tgt===LH){if(k==='beginPath')PR=[];else PR.push([k,a,toWorld(tgt.getTransform())]);return}return f(...a)}}
 function point(c){// make g draw on canvas context c (null = back to normal)
  if(!c){if(tgt){for(const k of METH)delete g[k];for(const k of ACC)delete g[k]}tgt=null;return}
  if(!tgt){for(const k of METH)g[k]=SPECIAL[k]||((...a)=>tgt[k](...a));for(const k of ACC)Object.defineProperty(g,k,{configurable:true,get:()=>tgt[k],set:v=>{tgt[k]=v}})}
  tgt=c}
 const copyState=(from,to)=>{to.setTransform(from.getTransform());for(const k of['globalAlpha','globalCompositeOperation','fillStyle','strokeStyle','lineWidth','font','textAlign','textBaseline','imageSmoothingEnabled'])to[k]=from[k]};

 /* ---------- layers ---------- */
 const mk=()=>{const c=document.createElement('canvas'),x=c.getContext('2d');x.imageSmoothingEnabled=false;return x};
 const LG=mk(),LO=mk(),LS=mk(),LA=mk(),LW=mk(),LH=mk();let AW=1024,AH=512;const WS=160;// LW: a small window around one sprite
 let cards=[],shelf={x:0,y:0,h:0},cur=null,VC=null;
 function sizeLayers(w,h){for(const c of[LG,LO,LS,LH])if(c.canvas.width!==w||c.canvas.height!==h){c.canvas.width=w;c.canvas.height=h;c.imageSmoothingEnabled=false}
  if(LW.canvas.width!==WS){LW.canvas.width=LW.canvas.height=WS;LW.imageSmoothingEnabled=false}
  if(LA.canvas.width!==AW||LA.canvas.height!==AH){LA.canvas.width=AW;LA.canvas.height=AH;LA.imageSmoothingEnabled=false}}
 function anchor(e){const k=e[1];return k==0?[e[3]*T+8,e[4]*T+14]:k==1||k==2?[e[2].x,e[2].y]:k==3?[P.x,P.y]:null}
 let SC=null,curE=null,entB=null,ER=null,roomCap=false;// the canvas this entry draws on (LW around a known spot, or the full-size LS)
 function beginEntry(e){const a=anchor(e),m=tgt.getTransform();let ox=0,oy=0;
  if(a){SC=LW;ox=Math.round((a[0]-VC.x)*VC.zv-WS/2);oy=Math.round((a[1]-VC.y)*VC.zv-WS*.72)}else SC=LS;
  for(const k of['globalAlpha','globalCompositeOperation','fillStyle','strokeStyle','lineWidth','font','textAlign','textBaseline','imageSmoothingEnabled'])SC[k]=tgt[k];
  SC.setTransform(m.a,m.b,m.c,m.d,m.e+OX-ox,m.f+OY-oy);point(SC);OX=ox;OY=oy;track=true;unknown=false;bb=[1e9,1e9,-1e9,-1e9];cur=e[0];curE=e;entB=null}
 function endEntry(){track=false;const c=SC.canvas,ox=OX,oy=OY;let x0=Math.max(0,Math.floor(bb[0])-1),y0=Math.max(0,Math.floor(bb[1])-1),x1=Math.min(c.width,Math.ceil(bb[2])+1),y1=Math.min(c.height,Math.ceil(bb[3])+1);
  const w=x1-x0,h=y1-y0,full=()=>{LO.save();LO.setTransform(1,0,0,1,0,0);LO.globalAlpha=1;LO.globalCompositeOperation='source-over';LO.drawImage(c,x0,y0,w,h,x0+ox,y0+oy,w,h);LO.restore()};
  if(w>0&&h>0){
   if(unknown||w>VC.w*.7||h>VC.h*.7){ST.big++;full()}
   else{if(shelf.x+w>AW){shelf.x=0;shelf.y+=shelf.h+1;shelf.h=0}
    if(shelf.y+h>AH){ST.overflow++;full()}
    else{LA.drawImage(c,x0,y0,w,h,shelf.x,shelf.y,w,h);
     const zv=VC.zv,X=VC.x+(x0+ox)/zv,Y=VC.y+(y0+oy)/zv;cards.push({ax:shelf.x,ay:shelf.y,w,h,X0:X,Y0:Y,X1:X+w/zv,Y1:Y+h/zv,foot:cur,e:curE,bld:entB});
     shelf.x+=w+1;if(h>shelf.h)shelf.h=h}}
   if(SC===LW&&(x0<=0||y0<=0||x1>=c.width||y1>=c.height))ST.clip=(ST.clip||0)+1;
   SC.save();SC.setTransform(1,0,0,1,0,0);SC.clearRect(x0,y0,w,h);SC.restore()}
  else if(curE&&curE.chars){const r=curE.chars[0];cards.push({ax:0,ay:0,w:0,h:0,X0:r.x-8,Y0:r.y-16,X1:r.x+8,Y1:r.y+7,foot:cur,e:curE,bld:null,fig:1})}
  const m=SC.getTransform(),R0=ER;for(const k of['globalAlpha','globalCompositeOperation','fillStyle','strokeStyle','lineWidth','font','textAlign','textBaseline','imageSmoothingEnabled'])R0[k]=SC[k];
  R0.setTransform(m.a,m.b,m.c,m.d,m.e+ox,m.f+oy);OX=0;OY=0;point(R0)}
 // one y-sorted entry, drawn the way NEWDRAW (002) draws it
 function drawEntry(e,tm){
  if(e[1]==0){const o=e[2],x=e[3],y=e[4],bx=x*T+8,by=y*T+14,s=o.shake>0?(o.shake-=.016,Math.round(Math.sin(tm*60))):0;
   if(OBJHD&&OBJHD(o,x,y,bx,by,s,tm)){}else if(o.t=='tree'){shd(bx,by-1,18);Rg(bx-3+s,by-9,6,9,O);Rg(bx-2+s,by-9,4,8,BO);Rg(bx+1+s,by-9,1,8,'#704820');g.drawImage(tC[(x*7+y*3)&1],bx-13+s,by-27)}
   else if(o.t=='rock'){shd(bx,by-1,14);g.drawImage(rC,bx-7+s,by-10)}else if(o.t=='ore'){shd(bx,by-1,14);g.drawImage(oreC,bx-7+s,by-10)}else if(o.t=='pine'){shd(bx,by-1,16);Rg(bx-2+s,by-7,4,7,O);Rg(bx-1+s,by-7,2,6,BO);g.drawImage(pineC,bx-12+s,by-34)}else if(o.t=='cactus'){shd(bx,by-1,12);g.drawImage(cacC,bx-8+s,by-22)}else{shd(bx,by-1,14);g.drawImage(bC,bx-7+s,by-10)}}
  else if(e[1]==1)pF(e[2],tm);else if(e[1]==2)pS(e[2],tm);else if(e[1]==4)e[2](tm);else pP(tm)}
 let capturing=false;
 // buildings drawn from 057's picture (town buildings and player houses, not Dusthaven's or a Dev Suite look) get a real 3D model
 if(typeof drBld==='function'){const _db=drBld;drBld=function(b,tm){if(capturing&&b&&b.castle)entB=b;return _db.apply(this,arguments)}}
 if(typeof G3T!=='undefined'&&G3T.drawBld){const _gd=G3T.drawBld;G3T.drawBld=function(b,tm){if(capturing&&b&&!b.castle)entB=b;return _gd.apply(this,arguments)}}
 const _lh294=LHOOK;LHOOK=(L,x0,y0,x1,y1,tm)=>{if(_lh294)_lh294(L,x0,y0,x1,y1,tm);if(!capturing)return;
  for(let i=0;i<L.length;i++){const e=L[i];L[i]=[e[0],4,t=>{beginEntry(e);try{drawEntry(e,t)}catch(er){self.SQERR&&SQERR(er,'294-2')}finally{endEntry()}}]}
  L.push([1e12,4,()=>{copyState(LG,LO);point(LO)}])};

 /* ---------- three.js scene ---------- */
 function tex(c){const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.colorSpace=THREE.SRGBColorSpace;return t}
 // heights of the ground in world pixels (Hollow: rock ground is a low rise, water lies lower with banks; everything else level)
 const TH=t=>t===3?8:t===0?-6:0;
 // the tile grid under the camera: Hollow's, or the island's while on one
 let GT=null,GW=0,GH=0;const grid=()=>{const R=SCENE&&SCENE.room;if(R&&R.region&&R.tiles){GT=R.tiles;GW=R.w;GH=R.h}else{GT=tile;GW=N;GH=N}};
 const hAt=(x,y)=>{if(!GT)grid();const i=Math.floor(x/T),j=Math.floor(y/T);return i<0||j<0||i>=GW||j>=GH?-6:TH(GT[j*GW+i])};
 function init3D(){const r=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance'});r.setPixelRatio(1);r.outputColorSpace=THREE.SRGBColorSpace;
  const sc=new THREE.Scene();sc.background=new THREE.Color('#2a5fb4');const cam=new THREE.PerspectiveCamera(FOV,1,4,6000);
  sc.add(new THREE.HemisphereLight('#ffffff','#8a8a7a',1.55));const sun=new THREE.DirectionalLight('#fff4e0',1.35);sun.position.set(-.5,1.2,.9);sc.add(sun);
  const tG=tex(LG.canvas),tO=tex(LO.canvas),tA=tex(LA.canvas);
  const mk=(mat,ro)=>{const m=new THREE.Mesh(new THREE.BufferGeometry(),mat);m.frustumCulled=false;m.renderOrder=ro;sc.add(m);return m};
  const ground=mk(new THREE.MeshBasicMaterial({map:tG,vertexColors:true}),0);
  const over=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:tO,transparent:true,depthTest:false,depthWrite:false}));over.rotation.x=-Math.PI/2;over.renderOrder=9;sc.add(over);
  const flat=mk(new THREE.MeshBasicMaterial({map:tA,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}),1);
  const stand=mk(new THREE.MeshBasicMaterial({map:tA,alphaTest:.5,side:THREE.DoubleSide,vertexColors:true}),2);
  const voxMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  // you, seen through whatever stands in front of you (drawn only where something nearer already covers you)
  const sil=mk(new THREE.MeshBasicMaterial({map:tA,color:'#101828',transparent:true,opacity:.5,alphaTest:.5,depthFunc:THREE.GreaterDepth,depthWrite:false,side:THREE.DoubleSide}),8);
  R3={r,sc,cam,tG,tO,tA,sz:{},aw:LA.canvas.width,ah:LA.canvas.height,ground,over,flat,stand,sil,voxMat,vox:new Map(),pool:new Map()}}
 // q: quads, 4 corners of (x,y,z,u,v,shade)
 function setQuads(mesh,q){const n=q.length/24,pos=new Float32Array(n*12),uv=new Float32Array(n*8),col=new Float32Array(n*12),idx=new Uint32Array(n*6);
  for(let i=0;i<n;i++){for(let k=0;k<4;k++){const s=i*24+k*6,o=i*4+k;pos[o*3]=q[s];pos[o*3+1]=q[s+1];pos[o*3+2]=q[s+2];uv[o*2]=q[s+3];uv[o*2+1]=q[s+4];col[o*3]=col[o*3+1]=col[o*3+2]=q[s+5]}
   const b=i*4;idx.set([b,b+1,b+2,b,b+2,b+3],i*6)}
  const gm=mesh.geometry;gm.setAttribute('position',new THREE.BufferAttribute(pos,3));gm.setAttribute('uv',new THREE.BufferAttribute(uv,2));gm.setAttribute('color',new THREE.BufferAttribute(col,3));gm.setIndex(new THREE.BufferAttribute(idx,1))}

 /* ---------- world objects as voxel models ---------- */
 // A tree, rock or ore sprite is turned into a round 3D shape: each 2-pixel row of the sprite becomes a disc as wide as the row,
 // and every little cube takes the colour of the sprite pixel in front of it. Built once per look (type + size) and reused.
 const VS=2,VOXT=new Set(['tree','oak','willow','yew','maple','pine','rock','ore','gold','mith','adam','boulder','bush','nutbush','shroom','cactus','obi','obg','obm','oba']);
 const DIR6=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 // A figure is built once per look from the character's own drawings (front, side and back, drawn by the game at double detail
 // with all its gear): the body's shape comes from the plain body (no worn looks), its colours from the full drawing painted on
 // from each side. Head, body, arms and legs are separate parts so walking swings the limbs. 1 block = half a game pixel.
 const FIGS=new Map(),FIGPOOL=new Map();let figUsed=new Map(),FC=null;
 function figDraw(ch,d){const c=document.createElement('canvas');c.width=64;c.height=80;c.hd2=true;const x=c.getContext('2d');x.setTransform(2,0,0,2,0,0);x.imageSmoothingEnabled=false;
  const sv=GC,cap=capturing;capturing=false;GC=x;try{cpIn(ch,d,0,16,29,false)}catch(e){self.SQERR&&SQERR(e,'294-f1')}finally{GC=sv;capturing=cap}
  const im=x.getImageData(0,0,64,80);return{w:64,h:80,d:im.data}}
 const fOp=(im,x,y)=>x>=0&&y>=0&&x<im.w&&y<im.h&&im.d[(y*im.w+x)*4+3]>=128;
 const fDark=(im,x,y)=>{const i=(y*im.w+x)*4;return im.d[i]*.3+im.d[i+1]*.59+im.d[i+2]*.11<40};
 const fPx=(im,x,y)=>{const i=(y*im.w+x)*4;return[im.d[i]/255,im.d[i+1]/255,im.d[i+2]/255]};
 // a dark pixel is the drawing's outline only at its edge (next to see-through); inside it is a detail (eyes, belt) and stays
 function fCol(im,x,y){if(!fOp(im,x,y))return null;if(!fDark(im,x,y))return fPx(im,x,y);
  if(fOp(im,x+1,y)&&fOp(im,x-1,y)&&fOp(im,x,y+1)&&fOp(im,x,y-1)&&fOp(im,x+2,y)&&fOp(im,x-2,y))return fPx(im,x,y);
  for(let k=1;k<5;k++)for(const[a,b]of[[0,k],[k,0],[-k,0],[0,-k]])if(fOp(im,x+a,y+b)&&!fDark(im,x+a,y+b))return fPx(im,x+a,y+b);return fPx(im,x,y)}
 // the top of a part (seen a lot from the tilted camera): the first non-outline colour going down from here in the front and
 // side drawings, mixed (the top row of a drawing is mostly outline)
 function fTop(F,S,col,sc,row){const dn=(im,x)=>{for(let y=Math.max(0,row);y<Math.min(80,row+8);y++)if(fOp(im,x,y)&&!fDark(im,x,y))return fPx(im,x,y);return null};
  const a=dn(F,col),b=dn(S,sc);if(a&&b)return[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];return a||b||fCol(F,col,row)}
 function figBuild(ch){FC=FC||new THREE.Color();const plain=Object.assign({},ch,{wr:[]});const F=figDraw(ch,0),S=figDraw(ch,2),B2=figDraw(ch,1),PF=figDraw(plain,0),PS=figDraw(plain,2);
  let foot=0,top=80;for(let y=0;y<80;y++)for(let x=0;x<64;x++)if(fOp(PF,x,y)){if(y+1>foot)foot=y+1;if(y<top)top=y}
  const Ht=foot-top,legT=Math.round(Ht*.22),bodyT=Math.round(Ht*.46),parts={head:new Map(),body:new Map(),armL:new Map(),armR:new Map(),legL:new Map(),legR:new Map()};
  // Where each part is in the drawings (the chibi drawing: head is the top half): front columns, side columns, rows
  const ext=(y0,y1,inX)=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let row=foot-y1;row<foot-y0;row++){for(let col=0;col<64;col++)if(fOp(PF,col,row)&&inX(col-32)){if(col<a)a=col;if(col>b)b=col}
    for(let sc=0;sc<64;sc++)if(fOp(PS,sc,row)){if(sc<c)c=sc;if(sc>d)d=sc}}return a>b?null:{c0:a,c1:b,s0:c,s1:d,r0:foot-y1,r1:foot-y0-1}};
  const REG={head:ext(bodyT,Ht,dx=>true),body:ext(legT,bodyT,dx=>dx>=-8&&dx<8),armL:ext(legT+1,bodyT,dx=>dx<-8),armR:ext(legT+1,bodyT,dx=>dx>=8),legL:ext(0,legT,dx=>dx<0),legR:ext(0,legT,dx=>dx>=0)};
  if(!REG.armL)REG.armL=REG.body;if(!REG.armR)REG.armR=REG.body;if(!REG.legL)REG.legL=REG.legR||REG.body;if(!REG.legR)REG.legR=REG.legL;
  // The model has its own proportions (Jace, Dec 3: smaller heads, rounder bodies): head about a third of the height, a rounded
  // body with sloped shoulders, round arms and legs. Same overall height as the drawing.
  const M=Ht,r=v=>v*M,BOX={};
  const shape=(name,x0,x1,y0,y1,z0,z1,inside)=>{BOX[name]=[x0,x1,y0,y1,z0,z1];const xa=Math.floor(x0),xb=Math.ceil(x1),ya=Math.floor(y0),yb=Math.ceil(y1),za=Math.floor(z0),zb=Math.ceil(z1);
   for(let y=ya;y<yb;y++)for(let x=xa;x<xb;x++)for(let z=za;z<zb;z++)if(inside(x+.5,y+.5,z+.5))parts[name].set(x+','+y+','+z,1)};
  const ell=(cx,cy,cz,rx,ry,rz)=>(x,y,z)=>((x-cx)/rx)**2+((y-cy)/ry)**2+((z-cz)/rz)**2<=1;
  // limb: an upright round rod with rounded ends
  const rod=(cx,cz,y0,y1,rr)=>(x,y,z)=>{const q=((x-cx)/rr)**2+((z-cz)/rr)**2;if(q>1)return false;const e=Math.min(y-y0,y1-y)/rr;return e>=1||q+(1-e)**2<=1.05};
  const hx=r(.16),hy=r(.165),hz=r(.15),hcy=r(.82);shape('head',-hx,hx,hcy-hy,hcy+hy,-hz,hz,ell(0,hcy,0,hx,hy,hz));
  const by0=r(.33),by1=r(.68),bx=r(.185),bz=r(.12);
  shape('body',-bx,bx,by0,by1,-bz,bz,(x,y,z)=>{const t=(y-by0)/(by1-by0);let w=1-.12*(1-t);if(t>.8)w*=Math.sqrt(Math.max(0,1-((t-.8)/.2)**2*.75));if(t<.12)w*=Math.sqrt(Math.max(0,1-((.12-t)/.12)**2*.5));
   if(Math.abs(x)<r(.06)&&y>by1-1.5)return true;return(x/(bx*w))**2+(z/(bz*Math.max(.75,w)))**2<=1});
  const ar=r(.058),ax=bx*.93+ar*.55,ay0=r(.37),ay1=r(.665);shape('armL',-ax-ar,-ax+ar,ay0,ay1,-ar,ar,rod(-ax,0,ay0,ay1,ar));shape('armR',ax-ar,ax+ar,ay0,ay1,-ar,ar,rod(ax,0,ay0,ay1,ar));
  const lx=r(.085),lr=r(.08),ly1=r(.37);shape('legL',-lx-lr,-lx+lr,0,ly1,-lr,lr,rod(-lx,0,-lr,ly1,lr));shape('legR',lx-lr,lx+lr,0,ly1,-lr,lr,rod(lx,0,-lr,ly1,lr));
  const piv={head:[0,hcy-hy,0],body:[0,by0,0],armL:[-ax,ay1-ar,0],armR:[ax,ay1-ar,0],legL:[-lx,ly1,0],legR:[lx,ly1,0]};
  // a voxel face's colour: its place in the part's box mapped onto the part's place in the drawing seen from that side
  const map=(name,x,y,z)=>{let B=BOX[name],g=REG[name]||REG.body,u=Math.min(.999,Math.max(0,(x+.5-B[0])/(B[1]-B[0]))),v=Math.min(.999,Math.max(0,(y+.5-B[2])/(B[3]-B[2]))),w=Math.min(.999,Math.max(0,(z+.5-B[4])/(B[5]-B[4])));
   // the head's face sits higher on the ball than in the drawing, so it shows from the tilted camera
   if(name==='head')v=Math.pow(v,1.6);
   return{col:g.c0+Math.floor(u*(g.c1-g.c0+1)),row:g.r1-Math.floor(v*(g.r1-g.r0+1)),sc:g.s0+Math.floor((1-w)*(g.s1-g.s0+1)),r0:g.r0}};
  const D=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],out={};
  for(const name in parts){const cells=parts[name],pv=piv[name],P=[],Nn=[],C=[];
   for(const k of cells.keys()){const[x,y,z]=k.split(',').map(Number),mp=map(name,x,y,z),col=mp.col,row=mp.row,sc=mp.sc;
    for(const d of D){if(cells.has((x+d[0])+','+(y+d[1])+','+(z+d[2])))continue;
     // the colour this face shows: the drawing seen from that side
     // the head is one colour per block, picked by which way that spot of the head faces (a face per side made the hair stripy:
     // looking down a round head, each step shows its top and then its front)
     let hc=null;if(name==='head'&&d[1]>=0){const B=BOX.head,nx=(x+.5)/((B[1]-B[0])/2),ny=(y+.5-(B[2]+B[3])/2)/((B[3]-B[2])/2),nz=(z+.5)/((B[5]-B[4])/2),ax2=Math.abs(nx),az=Math.abs(nz);
      hc=ny>.55&&ny>ax2&&ny>az?fTop(F,S,col,sc,mp.r0):az>=ax2?(nz>0?fCol(F,col,row):fCol(B2,63-col,row)):fCol(S,sc,row)}
     let c=hc||(d[2]>0?fCol(F,col,row):d[2]<0?fCol(B2,63-col,row):d[0]?fCol(S,sc,row):d[1]>0?fTop(F,S,col,sc,name==='head'?mp.r0:row):[.16,.13,.14]);
     if(!c)c=fCol(F,col,row)||fCol(S,sc,row)||fCol(PF,col,row)||[.5,.5,.5];FC.setRGB(c[0],c[1],c[2],THREE.SRGBColorSpace);c=[FC.r,FC.g,FC.b];
     const x0=x-pv[0],y0=y-pv[1],z0=z-pv[2],v=d[0]?[[0,0,0],[0,1,0],[0,1,1],[0,0,1]].map(q=>[x0+(d[0]>0?1:0),y0+q[1],z0+q[2]]):d[1]?[[0,0,0],[1,0,0],[1,0,1],[0,0,1]].map(q=>[x0+q[0],y0+(d[1]>0?1:0),z0+q[2]]):[[0,0,0],[1,0,0],[1,1,0],[0,1,0]].map(q=>[x0+q[0],y0+q[1],z0+(d[2]>0?1:0)]);
     // wind each face so its front side faces out (a double-sided material lights a face seen from its back as facing away)
     const e1=[v[1][0]-v[0][0],v[1][1]-v[0][1],v[1][2]-v[0][2]],e2=[v[2][0]-v[0][0],v[2][1]-v[0][1],v[2][2]-v[0][2]],cr=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
     const ord=cr[0]*d[0]+cr[1]*d[1]+cr[2]*d[2]>0?[0,1,2,0,2,3]:[0,2,1,0,3,2];
     // light it as the round shape it stands for, not as a flat step (steps lit top-bright/front-dark looked banded)
     const Bx=BOX[name],cx=(Bx[0]+Bx[1])/2,cy=(Bx[2]+Bx[3])/2,cz=(Bx[4]+Bx[5])/2,hx2=(Bx[1]-Bx[0])/2,hy2=(Bx[3]-Bx[2])/2,hz2=(Bx[5]-Bx[4])/2;
     let sn=name==='head'?[(x+.5-cx)/hx2,(y+.5-cy)/hy2,(z+.5-cz)/hz2]:[(x+.5-cx)/hx2,d[1]*.8,(z+.5-cz)/hz2];sn=[sn[0]+d[0]*.35,sn[1]+d[1]*.35,sn[2]+d[2]*.35];
     const sl=Math.hypot(sn[0],sn[1],sn[2])||1;sn=[sn[0]/sl,sn[1]/sl,sn[2]/sl];
     for(const i of ord){P.push(...v[i]);Nn.push(...sn);C.push(...c)}}}
   if(!P.length)continue;const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g2.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g2.setAttribute('color',new THREE.Float32BufferAttribute(C,3));out[name]={g:g2,pv}}
  return{parts:out,foot,top}}
 function figLook(ch,me){let key;try{key=JSON.stringify(ch)+(me&&typeof CLS!=='undefined'?JSON.stringify(CLS):'')}catch(e){key=String(Math.random())}
  let f=FIGS.get(key);if(f)return[key,f];if(FIGS.size>48){for(const[k,v]of FIGS){for(const n in v.parts)v.parts[n].g.dispose();FIGS.delete(k);const l=FIGPOOL.get(k);if(l){for(const gp of l)R3.sc.remove(gp);FIGPOOL.delete(k)}if(FIGS.size<=32)break}}
  f=figBuild(ch);FIGS.set(key,f);ST.figs=FIGS.size;return[key,f]}
 function figInstance(key,f,me){let l=FIGPOOL.get(key);if(!l){l=[];FIGPOOL.set(key,l)}const i=figUsed.get(key)||0;figUsed.set(key,i+1);let gp=l[i];
  if(!gp){gp=new THREE.Group();gp.scale.set(.5,.5,.5);gp.userData.p={};for(const n in f.parts){const pt=f.parts[n],m=new THREE.Mesh(pt.g,me?R3.figMe:R3.voxMat),o=new THREE.Group();if(me)m.renderOrder=9;o.position.set(pt.pv[0],pt.pv[1],pt.pv[2]);o.add(m);if(n==='head')o.userData.tilt=-.2;o.rotation.x=o.userData.tilt||0;
    if(me){const sm=new THREE.Mesh(pt.g,R3.figSil);sm.renderOrder=8;o.add(sm)}gp.add(o);gp.userData.p[n]=o}R3.sc.add(gp);l.push(gp)}
  gp.visible=true;return gp}
 function figFrame(){for(const l of FIGPOOL.values())for(const gp of l)gp.visible=false;figUsed=new Map();if(ST.fig===false)return;let n=0;
  // the player's see-through outline is drawn before the player's own body (both in the late pass), so it only tests against
  // the world's depth, not the player's own arm in front of its body
  if(!R3.figMe){R3.figMe=R3.voxMat.clone();R3.figMe.transparent=true;R3.figMe.opacity=1}
  if(!R3.figSil)R3.figSil=new THREE.MeshBasicMaterial({color:'#101828',transparent:true,opacity:.5,depthFunc:THREE.GreaterDepth,depthWrite:false,side:THREE.FrontSide});
  for(const c of cards){const rs=c.e&&c.e.chars;if(!rs)continue;for(const r of rs){let kf;try{kf=figLook(r.ch,r.me)}catch(e){self.SQERR&&SQERR(e,'294-f2');continue}
   const[key,f]=kf,gp=figInstance(key,f,r.me),fz=r.y+(f.foot-58)/2;gp.position.set(r.x,hAt(r.x,fz-1)+(r.st?.5:0),fz);
   gp.rotation.y=r.dir===1?Math.PI:r.dir===2?(r.fl?Math.PI/2:-Math.PI/2):0;const sw=r.st===1?.55:r.st===2?-.55:0,P2=gp.userData.p;
   if(P2.legL)P2.legL.rotation.x=sw;if(P2.legR)P2.legR.rotation.x=-sw;if(P2.armL)P2.armL.rotation.x=-sw*.8;if(P2.armR)P2.armR.rotation.x=sw*.8;n++}}ST.figN=n}
 // How far a model may reach toward the camera past its foot line: a canopy revolved all the way round covered people standing
 // just in front of the tree, who are in front of it in 2D (Dec 2: Ashfall's dead trees hid you). The front is cut flat there.
 const VFRONT=6;
 function voxModel(c){const o=c.e[2],key=o.t+'|'+(o.v||'')+'|'+(o.k||'')+'|'+c.w+'x'+c.h+'|'+Math.round(c.foot-c.Y0);let m=R3.vox.get(key);if(m)return m;
  const img=LA.getImageData(c.ax,c.ay,c.w,c.h).data,fr=Math.round(c.foot-c.Y0),cells=new Map(),col=new THREE.Color();
  const px=(x,y)=>{if(x<0||y<0||x>=c.w||y>=c.h)return null;const i=(y*c.w+x)*4;return img[i+3]>=128?i:-1};
  // a lacy sprite (a bare dead tree, sparse branches) would turn into a solid dark ball: it stays a standing picture
  {let fill=0,span=0;for(let y=0;y<fr;y++){let L=-1,R=-1,n=0;for(let x=0;x<c.w;x++)if(px(x,y)>=0){if(L<0)L=x;R=x;n++}if(R>=0){fill+=n;span+=R-L+1}}
   if(span&&fill/span<.62){m={n:0};R3.vox.set(key,m);return m}}
  for(let j=0;j+VS<=fr;j+=VS){let L=1e9,R=-1;for(let y=j;y<j+VS;y++)for(let x=0;x<c.w;x++)if(px(x,y)>=0){if(x<L)L=x;if(x>R)R=x}
   if(R<0)continue;const cx=(L+R+1)/2,rad=(R-L+1)/2,yi=(fr-j-VS)/VS;
   // a lathe: the cell at distance r from the axis takes the sprite's pixel at r on its side, so gaps (bare branches) stay open
   const at=X=>{let pi=-1;const x=Math.floor(X/VS)*VS;for(let yy=j;yy<j+VS&&pi<0;yy++)for(let xx=x;xx<x+VS&&pi<0;xx++){const q=px(xx,yy);if(q>=0)pi=q}return pi};
   for(let x=L-(L%VS);x<=R;x+=VS){const dx=x+VS/2-cx;
    for(let z=-Math.ceil(rad/VS)*VS;z<=Math.min(rad,VFRONT);z+=VS){const dz=z+VS/2,r=Math.sqrt(dx*dx+dz*dz);if(r>rad+.5)continue;
     const pi=at(dx<0?cx-r:cx+r-.01);if(pi<0)continue;cells.set((x/VS)+','+yi+','+(z/VS),pi)}}}
  // the sprites' dark outline would turn into black caps and rims on a 3D shape: an outline pixel takes the colour of the nearest
  // pixel inside it (below first, then toward the middle); the lighting draws the edges instead
  const dark=i=>img[i]*.3+img[i+1]*.59+img[i+2]*.11<40,inner=pi=>{if(!dark(pi))return pi;const q=pi/4,x=q%c.w,y=(q/c.w)|0,mid=c.w/2;
   for(let k=1;k<=5;k++){const a=px(x,y+k);if(a>=0&&!dark(a))return a;const h=px(x+(x<mid?k:-k),y);if(h>=0&&!dark(h))return h}return pi};
  const P=[],Nn=[],Cc=[];
  for(const[k,p0]of cells){const pi=inner(p0);const[i,j,l]=k.split(',').map(Number);col.setRGB(img[pi]/255,img[pi+1]/255,img[pi+2]/255,THREE.SRGBColorSpace);
   for(const[a,b,d]of DIR6){if(cells.has((i+a)+','+(j+b)+','+(l+d)))continue;
    // the face of the cube toward (a,b,d), as two triangles
    const x0=i*VS,y0=j*VS,z0=l*VS-6,ax=a?1:0,ay=b?1:0;const cs=[];
    for(const[u,v]of[[0,0],[1,0],[1,1],[0,1]]){let X,Y,Z;if(ax){X=x0+(a>0?VS:0);Y=y0+u*VS;Z=z0+v*VS}else if(ay){Y=y0+(b>0?VS:0);X=x0+u*VS;Z=z0+v*VS}else{Z=z0+(d>0?VS:0);X=x0+u*VS;Y=y0+v*VS}cs.push([X,Y,Z])}
    const flip=(a+b+d)<0!==!!ay;const ord=flip?[0,2,1,0,3,2]:[0,1,2,0,2,3];
    for(const q of ord){P.push(...cs[q]);Nn.push(a,b,d);Cc.push(col.r,col.g,col.b)}}}
  const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g2.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g2.setAttribute('color',new THREE.Float32BufferAttribute(Cc,3));
  m={g:g2,n:cells.size};R3.vox.set(key,m);ST.voxKeys=R3.vox.size;return m}
 function voxMesh(key,m,used){let list=R3.pool.get(key);if(!list){list=[];R3.pool.set(key,list)}const k=used.get(key)||0;used.set(key,k+1);
  let mesh=list[k];if(!mesh){mesh=new THREE.Mesh(m.g,R3.voxMat);R3.sc.add(mesh);list.push(mesh)}mesh.visible=true;return mesh}

 /* ---------- buildings: the 3/4-view sprite folded into a box ---------- */
 // From the sprite's foot line up: the first part is the front wall, the rest (as tall as the building's solid footprint is deep)
 // is the roof, laid back as a slope over the footprint. The sides close the box. Footprint depth is read from solid().
 // Island castles (093's picture): a curtain wall 44 px high with merlons, two square towers 20 px wide and 66 high with
 // merlons, the gate and torches on the wall, banners above the towers.
 function castleModel(c,SQ){const b=c.bld,X0=b.tx*16,w=b.w*16,X1=X0+w,base=(b.ty+2)*16,g0=hAt(X0+w/2,base-2);
  const sx=c.w/(c.X1-c.X0),sy=c.h/(c.Y1-c.Y0),U=x=>(c.ax+Math.max(0,Math.min(c.w,(x-c.X0)*sx)))/AW,V=y=>1-(c.ay+Math.max(0,Math.min(c.h,(y-c.Y0)*sy)))/AH;
  const q=(p,sh)=>{for(const[x,h,z,u,v]of p)SQ.push(x,h,z,u,v,sh)};
  // a box: front face from the picture (rows ht..0 above the base), plain stone strips on the other faces, merlons as a front card
  const box=(x0,x1,D,ht,mt,su)=>{const zb=base-D,top=g0+ht,u0=U(su),u1=U(su+1),vb=V(base-2),vt=V(base-ht+3);
   q([[x0,g0,base,U(x0),V(base)],[x1,g0,base,U(x1),V(base)],[x1,top,base,U(x1),V(base-ht)],[x0,top,base,U(x0),V(base-ht)]],1);
   q([[x0,g0,zb,u0,vb],[x0,g0,base,u1,vb],[x0,top,base,u1,vt],[x0,top,zb,u0,vt]],.74);
   q([[x1,g0,base,u0,vb],[x1,g0,zb,u1,vb],[x1,top,zb,u1,vt],[x1,top,base,u0,vt]],.66);
   q([[x0,g0,zb,u0,vb],[x1,g0,zb,u1,vb],[x1,top,zb,u1,vt],[x0,top,zb,u0,vt]],.6);
   q([[x0,top,base,u0,vt],[x1,top,base,u1,vt],[x1,top,zb,u1,vt],[x0,top,zb,u0,vt]],.85);
   q([[x0,top,base,U(x0),V(base-ht)],[x1,top,base,U(x1),V(base-ht)],[x1,g0+mt,base,U(x1),V(base-mt)],[x0,g0+mt,base,U(x0),V(base-mt)]],1)};
  box(X0+14,X1-14,14,44,49,X0+w/2-14);
  for(const tx of[X0,X1-20]){box(tx,tx+20,20,66,72,tx+9);
   const bx=tx===X0?X0+5:X1-15;q([[bx+3,g0+72,base-10,U(bx+3),V(base-70)],[bx+14,g0+72,base-10,U(bx+14),V(base-70)],[bx+14,g0+96,base-10,U(bx+14),V(base-96)],[bx+3,g0+96,base-10,U(bx+3),V(base-96)]],1)}
  BW.push({x0:X0+14,x1:X1-14,base,b:g0,roof:base-49,h:44})}
 // The World Market (079's picture): stone hall 34 px high, tiled roof rows 48..32 with 4 px eaves, sign and flags above.
 function mkModel(c,SQ){const b=c.bld,X0=b.tx*16,w=b.w*16,X1=X0+w,base=(b.ty+2)*16,D=18,zb=base-D,zr=base-D/2,g0=hAt(X0+w/2,base-2),top=g0+34,rid=top+9;
  const sx=c.w/(c.X1-c.X0),sy=c.h/(c.Y1-c.Y0),U=x=>(c.ax+Math.max(0,Math.min(c.w,(x-c.X0)*sx)))/AW,V=y=>1-(c.ay+Math.max(0,Math.min(c.h,(y-c.Y0)*sy)))/AH;
  const q=(p,sh)=>{for(const[x,h,z,u,v]of p)SQ.push(x,h,z,u,v,sh)};
  q([[X0,g0,base,U(X0),V(base)],[X1,g0,base,U(X1),V(base)],[X1,top,base,U(X1),V(base-34)],[X0,top,base,U(X0),V(base-34)]],1);
  const bu0=U(X0+2.2),bu1=U(X0+3.6),vb=V(base-1),vt=V(base-33),vm=V(base-24);
  q([[X0,g0,zb,bu0,vb],[X0,g0,base,bu1,vb],[X0,top,base,bu1,vt],[X0,top,zb,bu0,vt]],.74);
  q([[X1,g0,base,bu0,vb],[X1,g0,zb,bu1,vb],[X1,top,zb,bu1,vt],[X1,top,base,bu0,vt]],.66);
  q([[X0,g0,zb,bu0,vb],[X1,g0,zb,bu1,vb],[X1,top,zb,bu1,vt],[X0,top,zb,bu0,vt]],.6);
  q([[X0,top,zb,bu0,vt],[X0,top,base,bu1,vt],[X0,rid,zr,bu1,vm],[X0,rid,zr,bu0,vm]],.74);
  q([[X1,top,base,bu0,vt],[X1,top,zb,bu1,vt],[X1,rid,zr,bu1,vm],[X1,rid,zr,bu0,vm]],.66);
  const rx0=X0-4,rx1=X1+4,re=top-1.5,ru0=U(rx0),ru1=U(rx1),rvE=V(base-33),rvR=V(base-48);
  q([[rx0,re,base+3,ru0,rvE],[rx1,re,base+3,ru1,rvE],[rx1,rid,zr,ru1,rvR],[rx0,rid,zr,ru0,rvR]],1.04);
  q([[rx1,re,zb-3,ru0,rvE],[rx0,re,zb-3,ru1,rvE],[rx0,rid,zr,ru1,rvR],[rx1,rid,zr,ru0,rvR]],.8);
  // the sign and the two flags stand on the roof's front edge, as drawn (rows 72..48 above the base)
  const f0=X0-4,f1=X1+12,zs=base+.5,hs=g0+48;q([[f0,hs,zs,U(f0),V(base-48)],[f1,hs,zs,U(f1),V(base-48)],[f1,hs+24,zs,U(f1),V(base-72)],[f0,hs+24,zs,U(f0),V(base-72)]],1);
  BW.push({x0:X0,x1:X1,base,b:g0,roof:base-48,h:34})}
 // Dusthaven's adobe houses: flat roof behind a parapet with merlons (057: walls 32 px, parapet band 38..32, merlons 42..38).
 function dhModel(c,SQ){const b=c.bld,X0=b.tx*16,w=b.w*16,X1=X0+w,base=(b.ty+2)*16,D=14,zb=base-D,g0=hAt(X0+w/2,base-2),top=g0+32;
  const sx=c.w/(c.X1-c.X0),sy=c.h/(c.Y1-c.Y0),U=x=>(c.ax+Math.max(0,Math.min(c.w,(x-c.X0)*sx)))/AW,V=y=>1-(c.ay+Math.max(0,Math.min(c.h,(y-c.Y0)*sy)))/AH;
  const q=(p,sh)=>{for(const[x,h,z,u,v]of p)SQ.push(x,h,z,u,v,sh)};
  q([[X0,g0,base,U(X0),V(base)],[X1,g0,base,U(X1),V(base)],[X1,top,base,U(X1),V(base-32)],[X0,top,base,U(X0),V(base-32)]],1);
  const bu0=U(X0+2.2),bu1=U(X0+3.6),vb=V(base-5),vt=V(base-30);
  q([[X0,g0,zb,bu0,vb],[X0,g0,base,bu1,vb],[X0,top,base,bu1,vt],[X0,top,zb,bu0,vt]],.74);
  q([[X1,g0,base,bu0,vb],[X1,g0,zb,bu1,vb],[X1,top,zb,bu1,vt],[X1,top,base,bu0,vt]],.66);
  q([[X0,g0,zb,bu0,vb],[X1,g0,zb,bu1,vb],[X1,top,zb,bu1,vt],[X0,top,zb,bu0,vt]],.6);
  // flat roof (wall plaster, darker) and the parapet band all round, merlons on the front
  q([[X0,top,base,U(X0),V(base-6)],[X1,top,base,U(X1),V(base-6)],[X1,top,zb,U(X1),V(base-30)],[X0,top,zb,U(X0),V(base-30)]],.8);// roof: the wall's brick courses
  const p0=X0-2,p1=X1+2,ph=top+6,pu0=U(p0),pu1=U(p1),pvB=V(base-32),pvT=V(base-38),su0=U(X0),su1=U(X0+1);
  q([[p0,top,base+1,pu0,pvB],[p1,top,base+1,pu1,pvB],[p1,ph,base+1,pu1,pvT],[p0,ph,base+1,pu0,pvT]],1);
  q([[p0,ph,base+1,pu0,V(base-38)],[p1,ph,base+1,pu1,V(base-38)],[p1,ph+4,base+1,pu1,V(base-42)],[p0,ph+4,base+1,pu0,V(base-42)]],1);
  q([[p0,top,zb-1,su0,pvB],[p0,top,base+1,su1,pvB],[p0,ph,base+1,su1,pvT],[p0,ph,zb-1,su0,pvT]],.74);
  q([[p1,top,base+1,su0,pvB],[p1,top,zb-1,su1,pvB],[p1,ph,zb-1,su1,pvT],[p1,ph,base+1,su0,pvT]],.66);
  q([[p0,top,zb-1,pu0,pvB],[p1,top,zb-1,pu1,pvB],[p1,ph,zb-1,pu1,pvT],[p0,ph,zb-1,pu0,pvT]],.6);
  q([[p0,ph,base+1,su0,pvT],[p1,ph,base+1,su1,pvT],[p1,ph,zb-1,su1,pvT],[p0,ph,zb-1,su0,pvT]],.9);// parapet top seen from above
  // the shop sign (above the wall on Dusthaven) as a board standing on the parapet
  if(b.sc){const sx0=X0+(w>>1)-10,sx1=sx0+20;q([[sx0,ph+3,base+1.4,U(sx0),V(base-41)],[sx1,ph+3,base+1.4,U(sx1),V(base-41)],[sx1,ph+11,base+1.4,U(sx1),V(base-49)],[sx0,ph+11,base+1.4,U(sx0),V(base-49)]],1)}
  BW.push({x0:X0,x1:X1,base,b:g0,roof:base-42,h:32})}
 // A building as a real box: the picture's front wall (door, windows, sign) on the front face, plain boards on the sides and
 // back, a gable roof with the picture's shingles on both slopes, and the chimney as a little box with its smoke above.
 // Sizes are 057's: walls 28 px high, two tiles deep, roof rows 52..27 px above the base, eaves 4 px out.
 // Depth: the 2D picture shows a building as front wall + roof (52 px), not wall + two tiles of depth; a box two tiles deep
 // stood 10-30 px taller on screen than the picture and hid lamps and people in the street behind it (Dec 2). The box is as
 // deep as the picture lets it be (Dusthaven's picture is nearly all facade).
 const WALLH=28,ROOFH=15,BDEP=20;let BW=[];
 function blob(FQ,x0,x1,z0,z1,h){const u0=0,u1=32/AW,vT=1,vB=1-16/AH;FQ.push(x0,h+.05,z1,u0,vB,1, x1,h+.05,z1,u1,vB,1, x1,h+.05,z0,u1,vT,1, x0,h+.05,z0,u0,vT,1)}
 function bldModel(c,SQ){if(c.bld.dh)return dhModel(c,SQ);const b=c.bld,X0=b.tx*16,w=b.w*16,X1=X0+w,base=(b.ty+2)*16,D=BDEP,zb=base-D,zr=base-D/2,g0=hAt(X0+w/2,base-2),top=g0+WALLH,rid=top+ROOFH;
  const sx=c.w/(c.X1-c.X0),sy=c.h/(c.Y1-c.Y0),U=x=>(c.ax+Math.max(0,Math.min(c.w,(x-c.X0)*sx)))/AW,V=y=>1-(c.ay+Math.max(0,Math.min(c.h,(y-c.Y0)*sy)))/AH;
  const q=(p,sh)=>{for(const[x,h,z,u,v]of p)SQ.push(x,h,z,u,v,sh)};
  // front wall
  q([[X0,g0,base,U(X0),V(base)],[X1,g0,base,U(X1),V(base)],[X1,top,base,U(X1),V(base-WALLH)],[X0,top,base,U(X0),V(base-WALLH)]],1);
  // sides and back: a 1-px column of plain boards (no post, no shutter), stretched
  const bu0=U(X0+2.2),bu1=U(X0+3.6),vb=V(base),vt=V(base-WALLH),vm=V(base-WALLH+10);
  q([[X0,g0,zb,bu0,vb],[X0,g0,base,bu1,vb],[X0,top,base,bu1,vt],[X0,top,zb,bu0,vt]],.74);
  q([[X1,g0,base,bu0,vb],[X1,g0,zb,bu1,vb],[X1,top,zb,bu1,vt],[X1,top,base,bu0,vt]],.66);
  q([[X0,g0,zb,bu0,vb],[X1,g0,zb,bu1,vb],[X1,top,zb,bu1,vt],[X0,top,zb,bu0,vt]],.6);
  // gable ends (triangles)
  q([[X0,top,zb,bu0,vt],[X0,top,base,bu1,vt],[X0,rid,zr,bu1,vm],[X0,rid,zr,bu0,vm]],.74);
  q([[X1,top,base,bu0,vt],[X1,top,zb,bu1,vt],[X1,rid,zr,bu1,vm],[X1,rid,zr,bu0,vm]],.66);
  // roof: both slopes carry the picture's shingle rows (ridge row at the top, dark eave at the bottom)
  const rx0=X0-4,rx1=X1+4,re=top-1.5,ru0=U(rx0),ru1=U(rx1),rvE=V(base-27),rvR=V(base-(b.fh?53:52));
  q([[rx0,re,base+3,ru0,rvE],[rx1,re,base+3,ru1,rvE],[rx1,rid,zr,ru1,rvR],[rx0,rid,zr,ru0,rvR]],1.04);
  q([[rx1,re,zb-3,ru0,rvE],[rx0,re,zb-3,ru1,rvE],[rx0,rid,zr,ru1,rvR],[rx1,rid,zr,ru0,rvR]],.8);
  // chimney (057 draws it for snow houses, smithies and smoking buildings) and its smoke as a standing card
  if(b.fh||b.k==='smith'||b.smoke){const cx=X1-(b.fh?16:15),cy=base-(b.fh?62:64),cz0=zr-6,cz1=zr+3,ct=rid+7,su0=U(cx+1),su1=U(cx+8),sv0=V(cy+13),sv1=V(cy+1);
   for(const[a0,a1,z0,z1,sh]of[[cx,cx+9,cz1,cz1,.95],[cx+9,cx,cz0,cz0,.6],[cx,cx,cz0,cz1,.75],[cx+9,cx+9,cz1,cz0,.68]])q([[a0,top,z0,su0,sv0],[a1,top,z1,su1,sv0],[a1,ct,z1,su1,sv1],[a0,ct,z0,su0,sv1]],sh);
   q([[cx,ct,cz0,U(cx),V(cy)],[cx+9,ct,cz0,U(cx+9),V(cy)],[cx+9,ct,cz1,U(cx+9),V(cy)],[cx,ct,cz1,U(cx),V(cy)]],.5);
   const zs=(cz0+cz1)/2;q([[cx-4,ct,zs,U(cx-4),V(cy)],[cx+13,ct,zs,U(cx+13),V(cy)],[cx+13,ct+24,zs,U(cx+13),V(cy-24)],[cx-4,ct+24,zs,U(cx-4),V(cy-24)]],1)}
  BW.push({x0:X0,x1:X1,base,b:g0,roof:base-52})}

 /* ---------- camera ---------- */
 const FOV=7;// nearly flat perspective: with 26 standing sprites near a wide phone's edges leaned and sheared (Dec 2)
 function camFor(Z0){// 3D camera around the player that shows about what the 2D view shows at the player's row
  const p=ST.pitch*Math.PI/180,hv=H/Z0,d=hv/(2*Math.tan(FOV*Math.PI/360))*1.05,fx=P.x,fz=P.y;
  return{p,d,fx,fz,cx:fx,cy:Math.sin(p)*d,cz:fz+Math.cos(p)*d}}
 function groundBounds(c){// where the screen's corners meet the floor (the far edge is capped)
  const p=c.p,f=FOV*Math.PI/360,a=W/H,near=c.cy/Math.tan(Math.min(1.5,p+f)),far=Math.min(near+900,c.cy/Math.tan(Math.max(.12,p-f)));/* the cap counts from the near edge: the camera is far away now */
  const zFar=c.cz-far,zNear=c.cz-near,slant=Math.hypot(far,c.cy),hw=slant*Math.tan(f)*a*1.05;
  return{x0:c.fx-hw,x1:c.fx+hw,y0:zFar-24,y1:zNear+40}}

 /* ---------- the frame ---------- */
 const active=()=>want&&R3&&!SCENE&&!failed;
 SQNEWDRAW.wrap('294 2.5D view',next=>function(cx,cy,x0,y0,x1,y1,vw,vh,tm){
  if(want&&!THREE&&!loading&&!failed)load3D();
  frame3D=false;if(!active())return next.apply(this,arguments);const self=this;
  capFrame((vx,vy,CW,CH)=>{const X0=Math.max(0,Math.floor(vx/T)),Y0=Math.max(0,Math.floor(vy/T)),X1=Math.min(N-1,Math.ceil((vx+CW)/T)),Y1=Math.min(N-1,Math.ceil((vy+CH)/T));next.call(self,vx,vy,X0,Y0,X1,Y1,CW,CH,tm)})});
 // Islands are rooms drawn by drawRoom (049: tiles baked into chunks, then items, monsters, NPCs and you in one y-sorted
 // list). Their items, the player and NPCs are caught as entries; what's drawn before the first one is the ground, what comes
 // after it (effects, shadows of NPCs) the overlay. Interiors and dungeons stay 2D. (Dec 2: islands were all 2D.)
 const activeRoom=()=>want&&R3&&!failed&&SCENE&&SCENE.room&&SCENE.room.region&&SCENE.room.tiles;
 SQDRAWROOM.wrap('294 2.5D islands',next=>function(tm){
  if(want&&!THREE&&!loading&&!failed&&SCENE&&SCENE.room&&SCENE.room.region)load3D();
  frame3D=false;if(!activeRoom())return next.apply(this,arguments);const self=this,args=arguments;roomCap=true;
  try{capFrame(()=>next.apply(self,args))}finally{roomCap=false;ER=LG}});
 const FLATF=new Set(['rug','window','shelf','rack']);
 const roomEntry=(e,f)=>{if(!ER||ER===LG){copyState(LG,LO);ER=LO}beginEntry(e);try{return f()}finally{endEntry()}};
 SQFURN.wrap('294 2.5D island items',next=>function(it,tm){if(!roomCap||!capturing||track||!it||FLATF.has(it.t))return next.apply(this,arguments);const self=this,a=arguments,fy=(it.y+(it.sh||1))*16-1;
  const e=it.t==='_en'?[fy,2,it.n]:it.t==='_obj'&&it.o?[fy,0,it.o,it.x,it.y]:[fy,4,null];return roomEntry(e,()=>next.apply(self,a))});
 SQPP.wrap('294 2.5D island player',next=>function(){if(!roomCap||!capturing||track)return next.apply(this,arguments);const self=this,a=arguments;return roomEntry([P.y+6,3],()=>next.apply(self,a))});
 // ---- 3D characters (Dec 3, Jace chose real 3D models over flat or thickened sprites) ----
 // A character drawn inside an entry (you, other players, NPCs: everything drawn by cP) is not painted into the sprite sheet:
 // the call is remembered and a 3D figure stands there instead. Whatever else the entry draws (shadow, tools, effects) stays.
 const cpIn=typeof cP==='function'?cP:null;
 if(cpIn)cP=function(ch,dir,st,ox,oy,fl){if(capturing&&track&&curE&&ST.fig!==false&&ch&&typeof ch==='object'&&isFinite(ox)&&isFinite(oy)){
   const m=tgt.getTransform();m.e+=OX;m.f+=OY;const U=toWorld(m),p=wpt(U,ox,oy);(curE.chars||(curE.chars=[])).push({ch,dir:dir|0,st:st|0,x:p[0],y:p[1],fl:!!fl,me:curE[1]===3});return}
  return cpIn.apply(this,arguments)};
 if(typeof cP==='function'){const _cp=cP;cP=function(){if(!roomCap||!capturing||track||ER!==LO)return _cp.apply(this,arguments);const self=this,a=arguments;return roomEntry([(a[4]|0)+6,2,null],()=>_cp.apply(self,a))}}
 function capFrame(draw){
  const t0=performance.now(),Z0=Z,cX=camX,cY=camY,C=camFor(Z0),B=groundBounds(C);
  // the widest view that fits the layers at a whole-number zoom (1 texel per world pixel or more)
  // the layers hold just what the camera sees, at 1 texel per world pixel (the game's own art is drawn at that size;
  // Dec 1: layers as big as a 1.5x screen were ~9x the pixels and made the view far too slow on Jace's laptop)
  const zv=1,CW=Math.ceil(B.x1-B.x0),CH=Math.ceil(B.y1-B.y0),vx=Math.round(B.x0),vy=Math.round(B.y0);VC={x:vx,y:vy,zv,w:CW,h:CH};ST.zv=zv;
  sizeLayers(CW,CH);for(const c of[LG,LO,LS]){c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,CW,CH);c.restore()}
  LA.save();LA.setTransform(1,0,0,1,0,0);LA.clearRect(0,0,AW,AH);LA.restore();
  cards=[];DEF=[];PR=[];PROP=null;LOD=0;LOCLIP=0;shelf={x:34,y:0,h:18};
  // a soft round shadow at the sheet's corner, laid under 3D trees, rocks and buildings (they lost their 2D shadows)
  {const gr=LA.createRadialGradient(16,8,.5,16,8,7.6);gr.addColorStop(0,'rgba(10,16,24,.42)');gr.addColorStop(.6,'rgba(10,16,24,.22)');gr.addColorStop(1,'rgba(10,16,24,0)');
   LA.save();LA.setTransform(2,0,0,1,-16,0);LA.fillStyle=gr;LA.fillRect(8,0,16,16);LA.restore()}const ov0=ST.overflow;
  const W0=W,H0=H;realCam={Z:Z0,x:cX(),y:cY()};LG.setTransform(zv,0,0,zv,-vx*zv,-vy*zv);point(LG);capturing=true;Z=zv;W=CW;H=CH;camX=()=>vx;camY=()=>vy;// the game's camera and screen size, lent for the call
  grid();ER=LG;
  try{draw(vx,vy,CW,CH)}
  catch(e){self.SQERR&&SQERR(e,'294-3')}
  finally{capturing=false;track=false;point(null);Z=Z0;W=W0;H=H0;camX=cX;camY=cY}
  if(ST.overflow>ov0){if(AH<AW)AH*=2;else if(AW<4096&&(!R3||AW*2<=R3.r.capabilities.maxTextureSize))AW*=2}// grows for the next frame; render3D makes a new texture for it
  const t1=performance.now();ST.capMs=Math.round((t1-t0)*10)/10;
  try{render3D(C)}catch(e){failed='render: '+(e&&e.message);self.SQERR&&SQERR(e,'294-4')}
  g.save();g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;g.drawImage(R3.r.domElement,0,0,W,H);g.restore();ST.glMs=Math.round((performance.now()-t1)*10)/10;
  frame3D=true;afterCapture();const dq=DEF;DEF=[];for(const j of dq){try{j()}catch(e){self.SQERR&&SQERR(e,'294-8')}}
  ST.frames++;ST.cards=cards.length;ST.ms=Math.round((performance.now()-t0)*10)/10}
 function render3D(C){// a WebGL texture keeps the size it was made with: when the sprite sheet grows, make a new one (Dec 1: 1.5x screens
  // overflowed 1024, the sheet became 2048 but the texture stayed 1024 and every sprite showed a magnified wrong corner)
  // Same for every layer (Dec 1 evening: tilting the camera or resizing the window changes the ground layer's size; the upload
  // failed with INVALID_VALUE, the floor kept an old picture while the camera moved on, and the ground seemed to travel with you)
  const refit=(k,c,mats)=>{const t=R3[k];if(t.image===c&&R3.sz[k]===c.width+'x'+c.height)return;t.dispose();const n=tex(c);R3[k]=n;R3.sz[k]=c.width+'x'+c.height;for(const m of mats){m.material.map=n;m.material.needsUpdate=true}ST.texNew=(ST.texNew||0)+1};
  refit('tA',LA.canvas,[R3.flat,R3.stand,R3.sil]);refit('tG',LG.canvas,[R3.ground]);refit('tO',LO.canvas,[R3.over]);R3.aw=LA.canvas.width;R3.ah=LA.canvas.height;
  const {r,cam,tG,tO,tA,ground,over,flat,stand}=R3;
  if(r.domElement.width!==W||r.domElement.height!==H)r.setSize(W,H,false);
  const baseP=hAt(P.x,P.y-2);
  cam.aspect=W/H;cam.near=Math.max(4,C.d-1200);cam.far=C.d+2400;cam.updateProjectionMatrix();cam.position.set(C.cx,C.cy+baseP,C.cz);cam.lookAt(C.fx,baseP,C.fz);
  over.scale.set(VC.w,VC.h,1);over.position.set(VC.x+VC.w/2,baseP+.3,VC.y+VC.h/2);
  // the ground: one quad per tile at its height, and a cliff face wherever a tile is higher than its neighbour
  const GQ=[],uO=x=>(x-VC.x)/VC.w,vO=y=>1-(y-VC.y)/VC.h,tx0=Math.max(0,Math.floor(VC.x/T)),ty0=Math.max(0,Math.floor(VC.y/T)),tx1=Math.min(GW-1,Math.floor((VC.x+VC.w)/T)),ty1=Math.min(GH-1,Math.floor((VC.y+VC.h)/T));
  for(let j=ty0;j<=ty1;j++)for(let i=tx0;i<=tx1;i++){const h=TH(GT[j*GW+i]),X=i*T,Y=j*T,u0=uO(X),u1=uO(X+T),v0=vO(Y),v1=vO(Y+T);
   GQ.push(X,h,Y+T,u0,v1,1, X+T,h,Y+T,u1,v1,1, X+T,h,Y,u1,v0,1, X,h,Y,u0,v0,1);
   const side=(nh,ax,az,bx,bz,ua,va,ub,vb,sh)=>{if(nh>=h)return;GQ.push(ax,nh,az,ua,va,sh*.8, bx,nh,bz,ub,vb,sh*.8, bx,h,bz,ub,vb,sh, ax,h,az,ua,va,sh)};
   const nb=(a,b)=>a<0||b<0||a>=GW||b>=GH?-6:TH(GT[b*GW+a]),e=.5/VC.h;
   side(nb(i,j+1),X,Y+T,X+T,Y+T,u0,v1+e,u1,v1+e,.78);side(nb(i,j-1),X+T,Y,X,Y,u1,v0-e,u0,v0-e,.9);
   side(nb(i+1,j),X+T,Y+T,X+T,Y,u1,v1,u1,v0,.66);side(nb(i-1,j),X,Y,X,Y+T,u0,v0,u0,v1,.66)}
  setQuads(ground,GQ);
  // sprites
  const lean=0,cl=Math.cos(lean),sl=Math.sin(lean);LEAN={cl,sl};const FQ=[],SQ=[],SIL=[],used=new Map();let nv=0,nb2=0;
  for(const list of R3.pool.values())for(const m of list)m.visible=false;BW=[];
  for(const c of cards){const u0=c.ax/AW,u1=(c.ax+c.w)/AW,vT=1-c.ay/AH,vB=1-(c.ay+c.h)/AH,foot=Math.min(c.Y1,Math.max(c.Y0,c.foot)),hh=foot-c.Y0,vF=vT-hh/(c.Y1-c.Y0)*(vT-vB),b=hAt((c.X0+c.X1)/2,foot-2);c.b=b;c.ft=foot;
   if(!c.w)continue;
   if(c.Y1>foot)FQ.push(c.X0,b+.1,c.Y1,u0,vB,1, c.X1,b+.1,c.Y1,u1,vB,1, c.X1,b+.1,foot,u1,vF,1, c.X0,b+.1,foot,u0,vF,1);
   if(hh<=0)continue;const k=c.e&&c.e[1];
   if(k===0&&VOXT.has(c.e[2].t)&&ST.vox!==false){const m=voxModel(c);if(m.n){const mesh=voxMesh(m.g.uuid,m,used);mesh.position.set(c.X0,b,foot);nv++;const cx=(c.X0+c.X1)/2,r=Math.min(26,(c.X1-c.X0)*.42);blob(FQ,cx-r,cx+r,foot-6,foot+5,b);continue}}
   if(c.bld){const B=c.bld,x0=B.tx*16,x1=x0+B.w*16,bs=(B.ty+2)*16;blob(FQ,x0-6,x1+6,bs-(B.castle?22:B.dh?16:22),bs+7,b);if(c.bld.castle)castleModel(c,SQ);else bldModel(c,SQ);nb2++;continue}
   {const m=self.SQWMK&&SQWMK.spot;if(m&&k===4&&c.e[0]===(m.ty+2)*16&&c.X0<=m.tx*16&&c.X1>=(m.tx+m.w)*16){c.bld={tx:m.tx,ty:m.ty,w:m.w,market:1};mkModel(c,SQ);nb2++;continue}}
   const q=[c.X0,b,foot,u0,vF,1, c.X1,b,foot,u1,vF,1, c.X1,b+hh*cl,foot-hh*sl,u1,vT,1, c.X0,b+hh*cl,foot-hh*sl,u0,vT,1];SQ.push(...q);if(k===3)SIL.push(...q)}
  ST.voxels=nv;ST.boxes=nb2;
  setQuads(flat,FQ);setQuads(stand,SQ);setQuads(R3.sil,SIL);try{figFrame()}catch(e){self.SQERR&&SQERR(e,'294-f3')}
  tG.needsUpdate=tO.needsUpdate=tA.needsUpdate=true;r.render(R3.sc,cam)}

 /* ---------- world -> screen after a 3D frame ---------- */
 let frame3D=false,LEAN={cl:1,sl:0},TXT=[];const V3=()=>new THREE.Vector3();let pv=null;
 function proj(x,y,h){if(!pv)pv=V3();pv.set(x,h||0,y).project(R3.cam);return{x:(pv.x+1)/2*W,y:(1-pv.y)/2*H,z:pv.z}}
 window.SQW2S=(x,y,h)=>frame3D&&R3?proj(x,y,h):null;
 // a layer in virtual-screen pixels (LH) drawn onto the real screen as the floor would show it: thin rows, each scaled
 function flushLH(){if(!dirty){return}dirty=false;const zv=VC.zv,rows=72,rh=VC.h/rows,ga=REAL.globalCompositeOperation,al=REAL.globalAlpha;
  REAL.save();REAL.setTransform(1,0,0,1,0,0);REAL.globalCompositeOperation=ga;REAL.globalAlpha=al;REAL.imageSmoothingEnabled=false;
  for(let i=0;i<rows;i++){const v0=i*rh,v1=v0+rh,y0=VC.y+v0/zv,y1=VC.y+v1/zv,a=proj(VC.x,y0),b=proj(VC.x+VC.w/zv,y0),c=proj(VC.x,y1);
   if(a.z>1||c.z>1||!(b.x>a.x))continue;const dy=c.y-a.y;if(!(dy>0))continue;PROTO.drawImage.call(g,LH.canvas,0,v0,VC.w,rh,a.x,a.y,b.x-a.x,dy+.6)}
  REAL.restore();LH.save();LH.setTransform(1,0,0,1,0,0);LH.clearRect(0,0,VC.w,VC.h);LH.restore()}
 SQHUD.wrap('294 2.5D world effects',next=>function(){if(!frame3D)return next.apply(this,arguments);
  hud=true;stk=[];dirty=false;point(REAL);try{return next.apply(this,arguments)}finally{if(tgt===LH)flushLH();hud=false;stk=[];point(null)}});
 // A point above a character (a name tag, a chat bubble, a floating "!") belongs on that character's standing card, at that
 // height: find the character whose feet are just below the point; otherwise the point is on the ground.
 function up(x,y){let best=null,bs=1e9;for(const c of cards){const k=c.e&&c.e[1];if(!(k===2||k===3||(k===4&&c.X1-c.X0<=48)))continue;
   const cx=(c.X0+c.X1)/2,dy=c.ft-y;if(Math.abs(cx-x)>16||dy<-4||dy>96)continue;const sc=Math.abs(cx-x)+dy*.15;if(sc<bs){bs=sc;best=c}}
  if(!best){const h=hAt(x,y);return proj(x,y,h)}const h=Math.max(0,best.ft-y);return proj(x,best.ft-h*LEAN.sl,best.b+h*LEAN.cl)}
 window.SQW2SUP=(x,y)=>frame3D&&R3?up(x,y):null;
 function charAt(x,y){let best=null,bs=1e9;for(const c of cards){const k=c.e&&c.e[1];if(c.e&&c.e[3]==='prop')continue;if(!(k===2||k===3||(k===4&&c.X1-c.X0<=48)))continue;const ft=c.ft!==undefined?c.ft:Math.min(c.Y1,Math.max(c.Y0,c.foot));
   if(x<c.X0-24||x>c.X1+24||y<Math.min(c.Y0-48,ft-110)||y>c.Y0+6)continue;/* only above the head: a table or a spark in front of someone stays on the ground *//* marks above a head can sit a little to the side ("!") */const sc=Math.abs((c.X0+c.X1)/2-x)+(ft-y)*.1;if(sc<bs){bs=sc;best=c}}return best}
 function affineOf(f,ax,ay){const o=f(ax,ay),px=f(ax+1,ay),py=f(ax,ay+1),a=px.x-o.x,b=px.y-o.y,cc=py.x-o.x,d=py.y-o.y;return new DOMMatrix([a,b,cc,d,o.x-a*ax-cc*ay,o.y-b*ax-d*ay])}
 const wallAt=(x,y)=>{for(const w of BW)if(x>=w.x0-1&&x<=w.x1+1&&y<=w.base+1&&y>=w.base-(w.h||WALLH)-6)return w;return null};
 function localAffine(ax,ay,light){const ch=!light&&charAt(ax,ay),wl=!ch&&wallAt(ax,ay);if(wl){const f=(x,y)=>proj(x,wl.base+.6,wl.b+(wl.base-y));const o=f(ax,ay),px=f(ax+1,ay),py=f(ax,ay+1),a=px.x-o.x,b=px.y-o.y,cc=py.x-o.x,d=py.y-o.y;return new DOMMatrix([a,b,cc,d,o.x-a*ax-cc*ay,o.y-b*ax-d*ay])}
  const c=ch,h=hAt(ax,ay),f=c?(x,y)=>proj(x,c.ft-(c.ft-y)*LEAN.sl,c.b+(c.ft-y)*LEAN.cl):(x,y)=>proj(x,y,h);
  const o=f(ax,ay),px=f(ax+1,ay),py=f(ax,ay+1),a=px.x-o.x,b=px.y-o.y,cc=py.x-o.x,d=py.y-o.y;return new DOMMatrix([a,b,cc,d,o.x-a*ax-cc*ay,o.y-b*ax-d*ay])}
 const projector={transformPoint:p=>{const q=up(p.x,p.y);return{x:q.x,y:q.y}}};
 // 082 aims by inverting the transform it saved while you were drawn. In a 2.5D frame it gets the 2D world matrix (so its
 // crosshair, drawn with setTransform, lands on the floor like the other world effects) whose inverse() casts a ray from the
 // camera through the pointer and finds where it meets a plane at body height above your ground.
 let realCam=null,rayV=null,rayD=null;
 function aimMatrix(){if(!realCam)return null;const m=new DOMMatrix([realCam.Z,0,0,realCam.Z,-Math.round(realCam.x*realCam.Z),-Math.round(realCam.y*realCam.Z)]);
  m.inverse=()=>({transformPoint:p=>{if(!R3||!THREE)return{x:NaN,y:NaN};if(!rayV){rayV=new THREE.Vector3();rayD=new THREE.Vector3()}
   rayV.set(p.x/W*2-1,1-p.y/H*2,.5).unproject(R3.cam);rayD.copy(rayV).sub(R3.cam.position).normalize();
   const hy=hAt(P.x,P.y-2)+10,t=(hy-R3.cam.position.y)/rayD.y;if(!(t>0))return{x:NaN,y:NaN};return{x:R3.cam.position.x+rayD.x*t,y:R3.cam.position.z+rayD.z*t}}});return m}
 window.SQ25AIM=()=>capturing?aimMatrix():null;
 function afterCapture(){// things saved during the capture that later steps use to find the screen
  try{if(window.SQMP&&SQMP.T)SQMP.T=projector}catch(e){self.SQERR&&SQERR(e,'294-6')}
  try{if(typeof FWT!=='undefined'&&FWT)FWT=new DOMMatrix([Z,0,0,Z,-Math.round(camX()*Z),-Math.round(camY()*Z)])}catch(e){self.SQERR&&SQERR(e,'294-7')}}

 /* ---------- loading and switching ---------- */
 async function load3D(){loading=true;try{THREE=await import(new URL('vendor/three-r160.module.js',location.href).href);init3D()}
  catch(e){failed='load: '+(e&&e.message);self.SQERR&&SQERR(e,'294-5');try{say('The 2.5D view could not start on this device.')}catch(e2){/*quiet*/}}finally{loading=false}}
 addEventListener('keydown',e=>{if(!allowed()||e.target&&e.target.closest&&e.target.closest('input,textarea,select'))return;
  if(e.key==='F2'){e.preventDefault();want=!want;try{say(want?'2.5D view on (test)':'2D view')}catch(er){/*quiet*/}}
},true);
 // Phones have no F2: on a device where the test view is allowed, Options shows a button to switch 2D / 2.5D
 SQOPTS.wrap('294 2.5D view',_o=>function(){const h=_o();if(!allowed())return h;const add='<button class="sb sq25opt">2.5D view (test): '+(want?'ON':'OFF')+'</button>';
  let k=h.indexOf('<div class="tl" style="margin-top:16px">CONTROLLER</div>');if(k<0)k=h.indexOf('<div class="tl" style="margin-top:22px');return k<0?h+add:h.slice(0,k)+add+h.slice(k)});
 try{pbd.addEventListener('click',e=>{if(!e.target.closest('.sq25opt'))return;e.stopPropagation();want=!want;try{sfx('talk');rPn()}catch(er){self.SQERR&&SQERR(er,'294-o')}},true)}catch(e){self.SQERR&&SQERR(e,'294-o2')}
 window.SQ25D={r3:()=>R3,layers:()=>({LG:LG.canvas,LA:LA.canvas,LO:LO.canvas}),room:()=>!!activeRoom(),trace:on=>{const r=TRACE;TRACE=on?[]:null;return r},surf:(x,y,light)=>({char:!!charAt(x,y),m:frame3D&&R3?localAffine(x,y,light):null}),walls:()=>BW.slice(),glErrors:()=>{if(!R3)return[];const gl=R3.r.getContext(),e=[];let x;while((x=gl.getError()))e.push(x);return e},pitch:v=>{ST.pitch=v},info:()=>R3?{tris:R3.r.info.render.triangles,calls:R3.r.info.render.calls,geos:R3.r.info.memory.geometries}:null,aimAt:(sx,sy)=>{const m=aimMatrix();return m?m.inverse().transformPoint({x:sx,y:sy}):null},cards:()=>cards,on:()=>!!(active()||activeRoom()),toggle:v=>{want=v===undefined?!want:!!v},state:()=>Object.assign({want,loaded:!!THREE,failed,AW,texW:R3?R3.tA.image.width:0,texMade:R3?R3.aw:0,AH,texH:R3?R3.ah:0,CW:VC?VC.w:0,CH:VC?VC.h:0},ST)};
})();
