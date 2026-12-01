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
// Scenes (interiors, dungeons, anything with SCENE set) stay 2D.
// Turn on: open the game with ?view=25d (remembered on this device, key sq_25d); ?view=2d turns it off for good.
// While it's allowed: F2 switches 2D / 2.5D, [ and ] tilt the camera. window.SQ25D = {on, toggle, state} for testing.
(()=>{
 const FLAG='sq_25d';
 try{const q=new URLSearchParams(location.search).get('view');
  if(q==='25d')localStorage.setItem(FLAG,'1');else if(q==='2d')localStorage.removeItem(FLAG);
  if(q){const u=new URL(location.href);u.searchParams.delete('view');history.replaceState(null,'',u.pathname+u.search+u.hash)}}catch(e){self.SQERR&&SQERR(e,'294-1')}
 const allowed=()=>{try{return localStorage.getItem(FLAG)==='1'}catch(e){return false}};
 let want=allowed(),THREE=null,loading=false,failed='',R3=null;
 const ST={pitch:52,frames:0,cards:0,overflow:0,ms:0,zv:0,big:0,lost:0};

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
 function pathBox(lw){if(!pts.length)return;const m=tgt.getTransform();for(let i=0;i<pts.length;i+=3){const r=pts[i+2]+lw;grow(m,pts[i]-r,pts[i+1]-r);grow(m,pts[i]+r,pts[i+1]+r)}}
 const REAL={};for(const k of METH)REAL[k]=(...a)=>PROTO[k].apply(g,a);
 for(const k of ACC){const d=Object.getOwnPropertyDescriptor(PROTO,k);Object.defineProperty(REAL,k,{get:()=>d.get.call(g),set:v=>d.set.call(g,v)})}
 const STY=['globalAlpha','globalCompositeOperation','fillStyle','strokeStyle','lineWidth','font','textAlign','textBaseline','imageSmoothingEnabled'];
 const sync=(a,b)=>{for(const k of STY)b[k]=a[k]};
 // the world transform 001's draw() uses (Z, camera): HUD steps that switch to it draw in world pixels
 const isWorld=m=>m.b===0&&m.c===0&&Math.abs(m.a-Z)<1e-6&&Math.abs(m.d-Z)<1e-6&&Math.abs(m.e+camX()*Z)<Z+1&&Math.abs(m.f+camY()*Z)<Z+1;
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
 let SC=null;// the canvas this entry draws on (LW around a known spot, or the full-size LS)
 function beginEntry(e){const a=anchor(e),m=tgt.getTransform();let ox=0,oy=0;
  if(a){SC=LW;ox=Math.round((a[0]-VC.x)*VC.zv-WS/2);oy=Math.round((a[1]-VC.y)*VC.zv-WS*.72)}else SC=LS;
  for(const k of['globalAlpha','globalCompositeOperation','fillStyle','strokeStyle','lineWidth','font','textAlign','textBaseline','imageSmoothingEnabled'])SC[k]=tgt[k];
  SC.setTransform(m.a,m.b,m.c,m.d,m.e+OX-ox,m.f+OY-oy);point(SC);OX=ox;OY=oy;track=true;unknown=false;bb=[1e9,1e9,-1e9,-1e9];cur=e[0]}
 function endEntry(){track=false;const c=SC.canvas,ox=OX,oy=OY;let x0=Math.max(0,Math.floor(bb[0])-1),y0=Math.max(0,Math.floor(bb[1])-1),x1=Math.min(c.width,Math.ceil(bb[2])+1),y1=Math.min(c.height,Math.ceil(bb[3])+1);
  const w=x1-x0,h=y1-y0,full=()=>{LO.save();LO.setTransform(1,0,0,1,0,0);LO.globalAlpha=1;LO.globalCompositeOperation='source-over';LO.drawImage(c,x0,y0,w,h,x0+ox,y0+oy,w,h);LO.restore()};
  if(w>0&&h>0){
   if(unknown||w>VC.w*.7||h>VC.h*.7){ST.big++;full()}
   else{if(shelf.x+w>AW){shelf.x=0;shelf.y+=shelf.h+1;shelf.h=0}
    if(shelf.y+h>AH){ST.overflow++;full()}
    else{LA.drawImage(c,x0,y0,w,h,shelf.x,shelf.y,w,h);
     const zv=VC.zv,X=VC.x+(x0+ox)/zv,Y=VC.y+(y0+oy)/zv;cards.push({ax:shelf.x,ay:shelf.y,w,h,X0:X,Y0:Y,X1:X+w/zv,Y1:Y+h/zv,foot:cur});
     shelf.x+=w+1;if(h>shelf.h)shelf.h=h}}
   if(SC===LW&&(x0<=0||y0<=0||x1>=c.width||y1>=c.height))ST.clip=(ST.clip||0)+1;
   SC.save();SC.setTransform(1,0,0,1,0,0);SC.clearRect(x0,y0,w,h);SC.restore()}
  const m=SC.getTransform();for(const k of['globalAlpha','globalCompositeOperation','fillStyle','strokeStyle','lineWidth','font','textAlign','textBaseline','imageSmoothingEnabled'])LG[k]=SC[k];
  LG.setTransform(m.a,m.b,m.c,m.d,m.e+ox,m.f+oy);OX=0;OY=0;point(LG)}
 // one y-sorted entry, drawn the way NEWDRAW (002) draws it
 function drawEntry(e,tm){
  if(e[1]==0){const o=e[2],x=e[3],y=e[4],bx=x*T+8,by=y*T+14,s=o.shake>0?(o.shake-=.016,Math.round(Math.sin(tm*60))):0;
   if(OBJHD&&OBJHD(o,x,y,bx,by,s,tm)){}else if(o.t=='tree'){shd(bx,by-1,18);Rg(bx-3+s,by-9,6,9,O);Rg(bx-2+s,by-9,4,8,BO);Rg(bx+1+s,by-9,1,8,'#704820');g.drawImage(tC[(x*7+y*3)&1],bx-13+s,by-27)}
   else if(o.t=='rock'){shd(bx,by-1,14);g.drawImage(rC,bx-7+s,by-10)}else if(o.t=='ore'){shd(bx,by-1,14);g.drawImage(oreC,bx-7+s,by-10)}else if(o.t=='pine'){shd(bx,by-1,16);Rg(bx-2+s,by-7,4,7,O);Rg(bx-1+s,by-7,2,6,BO);g.drawImage(pineC,bx-12+s,by-34)}else if(o.t=='cactus'){shd(bx,by-1,12);g.drawImage(cacC,bx-8+s,by-22)}else{shd(bx,by-1,14);g.drawImage(bC,bx-7+s,by-10)}}
  else if(e[1]==1)pF(e[2],tm);else if(e[1]==2)pS(e[2],tm);else if(e[1]==4)e[2](tm);else pP(tm)}
 let capturing=false;
 const _lh294=LHOOK;LHOOK=(L,x0,y0,x1,y1,tm)=>{if(_lh294)_lh294(L,x0,y0,x1,y1,tm);if(!capturing)return;
  for(let i=0;i<L.length;i++){const e=L[i];L[i]=[e[0],4,t=>{beginEntry(e);try{drawEntry(e,t)}catch(er){self.SQERR&&SQERR(er,'294-2')}finally{endEntry()}}]}
  L.push([1e12,4,()=>{copyState(LG,LO);point(LO)}])};

 /* ---------- three.js scene ---------- */
 function tex(c){const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.colorSpace=THREE.SRGBColorSpace;return t}
 function init3D(){const r=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance'});r.setPixelRatio(1);r.outputColorSpace=THREE.SRGBColorSpace;
  const sc=new THREE.Scene();sc.background=new THREE.Color('#2a5fb4');const cam=new THREE.PerspectiveCamera(26,1,4,4000);
  const tG=tex(LG.canvas),tO=tex(LO.canvas),tA=tex(LA.canvas);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:tG}));ground.rotation.x=-Math.PI/2;ground.renderOrder=0;sc.add(ground);
  const over=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:tO,transparent:true,depthTest:false,depthWrite:false}));over.rotation.x=-Math.PI/2;over.renderOrder=9;sc.add(over);
  const mkCards=(mat,ro)=>{const gm=new THREE.BufferGeometry(),m=new THREE.Mesh(gm,mat);m.frustumCulled=false;m.renderOrder=ro;sc.add(m);return m};
  const flat=mkCards(new THREE.MeshBasicMaterial({map:tA,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}),1);
  const stand=mkCards(new THREE.MeshBasicMaterial({map:tA,alphaTest:.5,side:THREE.DoubleSide}),2);
  R3={r,sc,cam,tG,tO,tA,aw:LA.canvas.width,ah:LA.canvas.height,ground,over,flat,stand}}
 function setQuads(mesh,q){// q: flat array of quads, 4 corners (x,y,z,u,v) each
  const n=q.length/20,pos=new Float32Array(n*12),uv=new Float32Array(n*8),idx=new Uint32Array(n*6);
  for(let i=0;i<n;i++){for(let k=0;k<4;k++){const s=i*20+k*5;pos[i*12+k*3]=q[s];pos[i*12+k*3+1]=q[s+1];pos[i*12+k*3+2]=q[s+2];uv[i*8+k*2]=q[s+3];uv[i*8+k*2+1]=q[s+4]}
   const b=i*4;idx.set([b,b+1,b+2,b,b+2,b+3],i*6)}
  const gm=mesh.geometry;gm.setAttribute('position',new THREE.BufferAttribute(pos,3));gm.setAttribute('uv',new THREE.BufferAttribute(uv,2));gm.setIndex(new THREE.BufferAttribute(idx,1));gm.computeBoundingSphere()}

 /* ---------- camera ---------- */
 const FOV=26;
 function camFor(Z0){// 3D camera around the player that shows about what the 2D view shows at the player's row
  const p=ST.pitch*Math.PI/180,hv=H/Z0,d=hv/(2*Math.tan(FOV*Math.PI/360))*1.05,fx=P.x,fz=P.y;
  return{p,d,fx,fz,cx:fx,cy:Math.sin(p)*d,cz:fz+Math.cos(p)*d}}
 function groundBounds(c){// where the screen's corners meet the floor (the far edge is capped)
  const p=c.p,f=FOV*Math.PI/360,a=W/H,far=Math.min(900,c.cy/Math.tan(Math.max(.12,p-f))),near=c.cy/Math.tan(Math.min(1.5,p+f));
  const zFar=c.cz-far,zNear=c.cz-near,slant=Math.hypot(far,c.cy),hw=slant*Math.tan(f)*a*1.05;
  return{x0:c.fx-hw,x1:c.fx+hw,y0:zFar-24,y1:zNear+40}}

 /* ---------- the frame ---------- */
 const active=()=>want&&R3&&!SCENE&&!failed;
 SQNEWDRAW.wrap('294 2.5D view',next=>function(cx,cy,x0,y0,x1,y1,vw,vh,tm){
  if(want&&!THREE&&!loading&&!failed)load3D();
  frame3D=false;if(!active())return next.apply(this,arguments);
  const t0=performance.now(),Z0=Z,cX=camX,cY=camY,C=camFor(Z0),B=groundBounds(C);
  // the widest view that fits the layers at a whole-number zoom (1 texel per world pixel or more)
  // the layers hold just what the camera sees, at 1 texel per world pixel (the game's own art is drawn at that size;
  // Dec 1: layers as big as a 1.5x screen were ~9x the pixels and made the view far too slow on Jace's laptop)
  const zv=1,CW=Math.ceil(B.x1-B.x0),CH=Math.ceil(B.y1-B.y0),vx=Math.round(B.x0),vy=Math.round(B.y0);VC={x:vx,y:vy,zv,w:CW,h:CH};ST.zv=zv;
  sizeLayers(CW,CH);for(const c of[LG,LO,LS]){c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,CW,CH);c.restore()}
  LA.save();LA.setTransform(1,0,0,1,0,0);LA.clearRect(0,0,AW,AH);LA.restore();
  cards=[];shelf={x:0,y:0,h:0};const ov0=ST.overflow;
  const W0=W,H0=H;LG.setTransform(zv,0,0,zv,-vx*zv,-vy*zv);point(LG);capturing=true;Z=zv;W=CW;H=CH;camX=()=>vx;camY=()=>vy;// the game's camera and screen size, lent for the call
  const vw2=CW,vh2=CH,X0=Math.max(0,Math.floor(vx/T)),Y0=Math.max(0,Math.floor(vy/T)),X1=Math.min(N-1,Math.ceil((vx+vw2)/T)),Y1=Math.min(N-1,Math.ceil((vy+vh2)/T));
  try{next.call(this,vx,vy,X0,Y0,X1,Y1,vw2,vh2,tm)}
  catch(e){self.SQERR&&SQERR(e,'294-3')}
  finally{capturing=false;track=false;point(null);Z=Z0;W=W0;H=H0;camX=cX;camY=cY}
  if(ST.overflow>ov0){if(AH<AW)AH*=2;else if(AW<4096&&(!R3||AW*2<=R3.r.capabilities.maxTextureSize))AW*=2}// grows for the next frame; render3D makes a new texture for it
  const t1=performance.now();ST.capMs=Math.round((t1-t0)*10)/10;
  try{render3D(C)}catch(e){failed='render: '+(e&&e.message);self.SQERR&&SQERR(e,'294-4')}
  g.save();g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;g.drawImage(R3.r.domElement,0,0,W,H);g.restore();ST.glMs=Math.round((performance.now()-t1)*10)/10;
  frame3D=true;afterCapture();
  ST.frames++;ST.cards=cards.length;ST.ms=Math.round((performance.now()-t0)*10)/10});
 function render3D(C){// a WebGL texture keeps the size it was made with: when the sprite sheet grows, make a new one (Dec 1: 1.5x screens
  // overflowed 1024, the sheet became 2048 but the texture stayed 1024 and every sprite showed a magnified wrong corner)
  if(LA.canvas.width!==R3.aw||LA.canvas.height!==R3.ah){R3.tA.dispose();R3.tA=tex(LA.canvas);R3.aw=LA.canvas.width;R3.ah=LA.canvas.height;for(const m of[R3.flat,R3.stand]){m.material.map=R3.tA;m.material.needsUpdate=true}ST.atlasNew=(ST.atlasNew||0)+1}
  const {r,cam,tG,tO,tA,ground,over,flat,stand}=R3;
  if(r.domElement.width!==W||r.domElement.height!==H)r.setSize(W,H,false);
  cam.aspect=W/H;cam.updateProjectionMatrix();cam.position.set(C.cx,C.cy,C.cz);cam.lookAt(C.fx,0,C.fz);
  const vw=VC.w,vh=VC.h;
  for(const m of[ground,over]){m.scale.set(vw,vh,1);m.position.set(VC.x+vw/2,m===over?.2:0,VC.y+vh/2)}
  // cards: the part above the foot line stands up (leaning back a little at steep angles); the part below lies flat
  const lean=Math.max(0,(ST.pitch-35))*Math.PI/180*.5,cl=Math.cos(lean),sl=Math.sin(lean),FQ=[],SQ=[];
  for(const c of cards){const u0=c.ax/AW,u1=(c.ax+c.w)/AW,vT=1-c.ay/AH,vB=1-(c.ay+c.h)/AH,foot=Math.min(c.Y1,Math.max(c.Y0,c.foot)),vF=vT-(foot-c.Y0)/(c.Y1-c.Y0)*(vT-vB);
   if(foot>c.Y0){const hh=foot-c.Y0;SQ.push(c.X0,0,foot,u0,vF, c.X1,0,foot,u1,vF, c.X1,hh*cl,foot-hh*sl,u1,vT, c.X0,hh*cl,foot-hh*sl,u0,vT)}
   if(c.Y1>foot)FQ.push(c.X0,.1,c.Y1,u0,vB, c.X1,.1,c.Y1,u1,vB, c.X1,.1,foot,u1,vF, c.X0,.1,foot,u0,vF)}
  setQuads(flat,FQ);setQuads(stand,SQ);
  tG.needsUpdate=tO.needsUpdate=tA.needsUpdate=true;r.render(R3.sc,cam)}

 /* ---------- world -> screen after a 3D frame ---------- */
 let frame3D=false;const V3=()=>new THREE.Vector3();let pv=null;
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
 const projector={transformPoint:p=>{const q=proj(p.x,p.y);return{x:q.x,y:q.y}}};
 function afterCapture(){// things saved during the capture that later steps use to find the screen
  try{if(window.SQMP&&SQMP.T)SQMP.T=projector}catch(e){self.SQERR&&SQERR(e,'294-6')}
  try{if(typeof FWT!=='undefined'&&FWT)FWT=new DOMMatrix([Z,0,0,Z,-Math.round(camX()*Z),-Math.round(camY()*Z)])}catch(e){self.SQERR&&SQERR(e,'294-7')}}

 /* ---------- loading and switching ---------- */
 async function load3D(){loading=true;try{THREE=await import(new URL('vendor/three-r160.module.js',location.href).href);init3D()}
  catch(e){failed='load: '+(e&&e.message);self.SQERR&&SQERR(e,'294-5');try{say('The 2.5D view could not start on this device.')}catch(e2){/*quiet*/}}finally{loading=false}}
 addEventListener('keydown',e=>{if(!allowed()||e.target&&e.target.closest&&e.target.closest('input,textarea,select'))return;
  if(e.key==='F2'){e.preventDefault();want=!want;try{say(want?'2.5D view on (test)':'2D view')}catch(er){/*quiet*/}}
  else if(want&&(e.key==='['||e.key===']')){ST.pitch=Math.max(30,Math.min(80,ST.pitch+(e.key===']'?4:-4)))}},true);
 window.SQ25D={on:()=>active(),toggle:v=>{want=v===undefined?!want:!!v},state:()=>Object.assign({want,loaded:!!THREE,failed,AW,texW:R3?R3.tA.image.width:0,texMade:R3?R3.aw:0,AH,texH:R3?R3.ah:0,CW:VC?VC.w:0,CH:VC?VC.h:0},ST)};
})();
