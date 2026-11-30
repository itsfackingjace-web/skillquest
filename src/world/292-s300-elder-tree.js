// ---- 300. The Elder Tree (Briarwood's Elder Grove) ----
// Nov 29 (Jace): "redraw the very AI-looking Elder Grove tree on Briarwood to match the style of the game. It should be called the Elder
// Tree." 050 drew the grove's landmark ({t:'lm',k:'elder'}, 3 x 2 tiles) as a giant smooth trunk and blobs. It's drawn here in the
// game's pixel style (flat bands lit from the upper left, a 1 px dark outline), much older and bigger than 056's trees: a flared trunk
// in bark plates, roots sinking into the grass, limbs, an old bearded face, and a crown of little leaf clusters (not balls: Jace,
// Nov 29: "the leaves here look like just a bunch of awkward spheres"). It's pale and sickly, with bare twigs, tired eyes and falling
// leaves, until you finish its quest ("The elder tree should look more pale, and sickly until you complete the quest"), then deep
// green with golden leaves and open eyes. window.SQELDER = {canvas(kind), draw(it, tm), healed()}.
(()=>{
 // ---------- a little pixel buffer, like 056's ----------
 const hx=h=>{const n=parseInt(h.slice(1),16);return(0xff000000|((n&255)<<16)|(n&0xff00)|(n>>16))>>>0};
 const PL=a=>a.map(hx);
 const buf=(w,h)=>({w,h,d:new Uint32Array(w*h),id:new Uint8Array(w*h)});
 const put=(b,x,y,c,id)=>{x|=0;y|=0;if(x<0||y<0||x>=b.w||y>=b.h)return;b.d[y*b.w+x]=c;b.id[y*b.w+x]=id||1};
 let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 function outline(b,cols){const add=[];for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){const i=y*b.w+x;if(b.id[i])continue;let n=0;
  if(y<b.h-1&&b.id[i+b.w])n=b.id[i+b.w];else if(x>0&&b.id[i-1])n=b.id[i-1];else if(x<b.w-1&&b.id[i+1])n=b.id[i+1];else if(y>0&&b.id[i-b.w])n=b.id[i-b.w];if(n)add.push(i,n)}
  for(let k=0;k<add.length;k+=2){b.d[add[k]]=cols[add[k+1]]||cols[1];b.id[add[k]]=9}}
 function can(b){const c=document.createElement('canvas');c.width=b.w;c.height=b.h;const x=c.getContext('2d'),im=x.createImageData(b.w,b.h);new Uint32Array(im.data.buffer).set(b.d);x.putImageData(im,0,0);return c}
 // ---------- the tree ----------
 // canvas coordinates: the footprint (3 x 2 tiles) starts at x OX and its bottom edge is at y BY. Two looks: 'sick' (pale, thin,
 // bare twigs, grey bark) until you finish A Woodcutter's Tale, then 'well' (deep green, golden leaves).
 const CW=136,CH=136,OX=44,BY=130;
 const LOOK={
  well:{leaf:PL(['#0d2e1c','#15422a','#1e5a34','#2a743c','#3e8e46','#5ea854','#86c464']),bark:PL(['#24140a','#3c2412','#58361c','#744a26','#8e6032','#aa7c48']),
   moss:PL(['#34562a','#466e34','#5c8840']),line:{1:hx('#0a2214'),2:hx('#1c1008')},gold:PL(['#b8801c','#e8b030','#f8dc68']),dens:1,dead:0},
  sick:{leaf:PL(['#272a22','#3a3e32','#505642','#686e54','#828a6a','#9ea684','#bac0a2']),bark:PL(['#2a2420','#40372f','#594d42','#726456','#8b7d6c','#a49786']),
   moss:PL(['#5a604a','#6e745a','#868a6c']),line:{1:hx('#1a1c14'),2:hx('#1a1510'),3:hx('#2a2c22')},gold:null,dens:.5,dead:.07,deadc:PL(['#5e4a32','#7a6244','#957c58']),small:.86,twigs:1}};
 function build(kind){const L=LOOK[kind];seed=4242;const b=buf(CW,CH),cx=OX+24,BARK=L.bark,LEAF=L.leaf;
  const TT=BY-62;// trunk top (where the limbs start)
  // ---- limbs: drawn first, the crown covers most of them (the sick crown shows more) ----
  const limb=(x0,y0,x1,y1,w0,w1)=>{const n=Math.ceil(Math.hypot(x1-x0,y1-y0));for(let k=0;k<=n;k++){const t=k/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t,w=w0+(w1-w0)*t;
   for(let a=-w/2;a<=w/2;a+=.5){const u=(a+w/2)/Math.max(1,w);put(b,x+a,y,BARK[u<.25?4:u<.55?3:u<.8?2:1],2)}}};
  const LIMBS=[[cx-4,TT+6,cx-30,TT-24,9,3],[cx+4,TT+6,cx+30,TT-20,9,3],[cx,TT+4,cx-4,TT-36,8,3],[cx-14,TT-12,cx-44,TT-14,4,2],[cx+16,TT-8,cx+46,TT-10,4,2],[cx-2,TT-20,cx+14,TT-40,4,2]];
  for(const l of LIMBS)limb(...l);
  if(L.twigs){for(const[x0,y0,x1,y1]of[[cx-44,TT-14,cx-58,TT-26],[cx+46,TT-10,cx+60,TT-22],[cx+14,TT-40,cx+22,TT-58],[cx-30,TT-24,cx-38,TT-50],[cx-4,TT-36,cx-8,TT-62],[cx+30,TT-20,cx+44,TT-42]])limb(x0,y0,x1,y1,2.5,1)}
  // ---- trunk: thick, flared at the foot, rough bark in plates ----
  const half=y=>{const t=(y-TT)/(BY-TT);return 11+(t>.45?Math.pow((t-.45)/.55,1.7)*15:0)+(t<.12?(.12-t)*20:0)};
  const mid=y=>cx+Math.sin((y-TT)*.07)*1.5;
  for(let y=TT;y<BY;y++){const h=half(y),m=mid(y);for(let x=Math.floor(m-h);x<Math.ceil(m+h);x++){const u=(x+.5-(m-h))/(2*h);
   // bark plates: wavy crevices running up the trunk
   const ridge=Math.sin(u*Math.PI*7.5+Math.sin(y*.22+u*5)*1.1);let c=u<.18?5:u<.4?4:u<.66?3:u<.85?2:1;if(ridge>.82)c=Math.max(0,c-2);else if(ridge<-.75&&c<5)c++;
   put(b,x,y,BARK[c],2)}}
  // ---- roots ----
  // roots: tubes that leave the trunk's foot and sink into the ground (lit on top), over the trunk
  const root=(x0,dir,len,th,rise)=>{for(let k=0;k<len;k++){const x=x0+dir*k,t=k/len,w=Math.max(1.5,th*(1-t*.85)),mc=BY-1-Math.pow(1-t,1.6)*rise-w/2+1,top=Math.round(mc-w/2),bot=Math.min(BY-1,Math.round(mc+w/2));
    if(b.id[(top-1)*b.w+x]===2)put(b,x,top-1,BARK[0],2);for(let y=top;y<=bot;y++){const s2=(y-top)/Math.max(1,bot-top);put(b,x,y,BARK[s2<.22?5:s2<.5?4:s2<.8?3:2],2)}}};
  root(cx-10,-1,30,8,7);root(cx+10,1,30,8,7);root(cx-3,-1,15,6,3);root(cx+4,1,16,6,3);
  // moss / lichen in patches on the shaded side and the foot
  for(let q=0;q<6;q++){const mx=cx+9+Math.floor(rnd()*8),my=TT+14+Math.floor(rnd()*42);for(let k=0;k<14;k++){const x=mx+Math.round((rnd()-.5)*5),y=my+Math.round((rnd()-.5)*4);if(b.id[y*b.w+x]===2)put(b,x,y,L.moss[Math.floor(rnd()*3)],2)}}
  for(let x=cx-38;x<cx+39;x++)if(rnd()<.4){const y=BY-1-Math.floor(rnd()*3);if(b.id[y*b.w+x]===2)put(b,x,y,L.moss[1+Math.floor(rnd()*2)],2)}
  // ---- the face: an old, bearded tree. Heavy brows, deep-set eyes (tired and half shut while it's sick, open with a glint once
  // healed), a knotted nose, and a moustache and beard of moss.
  {const EY=BY-48,F=(x,y,c)=>put(b,cx+x,EY+y,c,2),B=BARK,M=L.moss,sick=kind==='sick';
   // smooth bark where the face is (no plates), in the trunk's own bands
   for(let y=EY-6;y<=EY+20;y++){const h=half(y),m=mid(y);for(let x=Math.ceil(cx-9);x<=cx+8;x++){const q=((x-cx+.5)/9.5)**2+((y-EY-6)/15)**2;if(q>1)continue;const u=(x+.5-(m-h))/(2*h);put(b,x,y,B[u<.18?5:u<.4?4:u<.66?3:u<.85?2:1],2)}}
   for(const s of[-1,1]){
    // brow: a thick ridge, lit on top, casting shadow on the eye; sad (inner end up) while sick
    for(let k=0;k<7;k++){const x=s*(2+k),y=sick?-4+Math.round(k*2/6):-3+Math.round(k/6);F(x,y-1,B[s<0?5:4]);F(x,y,B[s<0?3:2]);F(x,y+1,B[1])}
    // eye socket
    for(const[a,c]of[[-1,0],[0,0],[1,0],[-2,1],[-1,1],[0,1],[1,1],[2,1],[-1,2],[0,2],[1,2]])F(s*5+a,c+1,B[0]);
    if(sick){for(const a of[-2,-1,0,1,2])F(s*5+a,1,B[2]);F(s*5-2,2,B[1]);F(s*5+2,2,B[1])}// heavy lids, half shut
    else F(s*5-1,1,hx('#eef4d8'));// a glint
    // crow's feet and cheek creases
    F(s*9,1,B[1]);F(s*9,3,B[1]);F(s*3,6,B[1]);F(s*4,7,B[1])}
   // nose: a knot, lit on the left, with a shadow under it
   for(let y=1;y<=6;y++){F(-1,y,B[5]);F(0,y,B[4]);F(1,y,B[3]);F(2,y,B[1])}F(0,0,B[4]);F(1,0,B[3]);for(let x=-1;x<=2;x++)F(x,7,B[0]);F(-2,6,B[2]);F(3,6,B[1]);
   // mouth: a dark crack, corners up (healed) or down (sick)
   for(let x=-3;x<=3;x++)F(x,11,B[0]);for(let x=-2;x<=2;x++)F(x,12,sick?B[0]:B[1]);
   if(sick){F(-4,12,B[0]);F(4,12,B[0])}else{F(-4,10,B[0]);F(4,10,B[0])}
   // moustache of moss sweeping out from under the nose, and a beard hanging from the chin
   for(const s of[-1,1])for(const[a,c]of[[0,8],[1,8],[2,8],[1,9],[2,9],[3,9],[3,10],[4,10],[5,10],[5,11],[6,11],[6,12]])F(s<0?-a:a+1,c,M[s<0?2:1]);
   for(let y=13;y<=22;y++){const w=Math.round(5-(y-13)*.45+(y%3===0?1:0));for(let x=-w;x<=w;x++){if(Math.abs(x)===w&&((x+y)&1))continue;F(x,y,M[x<-1?2:x<2?1:0])}}
   for(const[x,y]of[[-2,23],[0,24],[2,23],[-1,23]])F(x,y,M[1])}
  // ---- the crown: lobes filled with little leaf clusters ----
  const cy=BY-88;
  const LOBES=[[cx,cy-6,30,20],[cx-30,cy+4,20,15],[cx+30,cy+4,20,15],[cx-16,cy+16,22,14],[cx+16,cy+16,22,14],[cx-48,cy+18,13,11],[cx+48,cy+18,13,11],[cx,cy+22,18,10],[cx-20,cy-22,16,11],[cx+20,cy-22,16,11],[cx,cy-30,13,9]];
  // stamps: small leaf clusters
  const ST=[['.##.','####','####','.#..'],['.##','###','##.'],['..#.','.###','####','.##.'],['#..','###','.##']];
  const stamps=[];
  const SM=L.small||1;for(const[lx0,ly0,rx0,ry0]of LOBES){const lx=cx+(lx0-cx)*SM,ly=cy+(ly0-cy)*SM+(1-SM)*30,rx=rx0*SM,ry=ry0*SM;for(let y=ly-ry;y<=ly+ry;y+=2.2)for(let x=lx-rx;x<=lx+rx;x+=2.6){const jx=x+(rnd()-.5)*2.4,jy=y+(rnd()-.5)*2;const nx=(jx-lx)/rx,ny=(jy-ly)/ry,q=nx*nx+ny*ny;if(q>1)continue;
    if(rnd()>L.dens&&q>.25)continue;
    const nz=Math.sqrt(1-q);let v=(-nx*.5-ny*.75+nz*.5)*.5+.5;v-=Math.max(0,(jy-cy)/60)*.35;// the underside is darker
    v-=Math.pow(Math.max(0,ny),2)*.3;v+=(rnd()-.5)*.14;stamps.push([jx,jy,v,ST[Math.floor(rnd()*ST.length)],rnd()<L.dead])}}
  stamps.sort((p,q)=>p[2]-q[2]);
  for(const[x,y,v,s,dead]of stamps){const n=LEAF.length,t=Math.max(0,Math.min(n-1,Math.floor(v*n)));const pal=dead&&L.deadc?L.deadc:LEAF;const tt=dead?Math.min(2,Math.floor(v*3)):t;
   s.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(row[i]==='#'){const c=j===0&&tt<pal.length-1&&!dead?pal[tt+1]:pal[tt];put(b,x+i-1,y+j-1,c,1)}})}
  // golden leaves (the healthy tree's own)
  if(L.gold)for(let k=0;k<26;k++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd()),x=Math.round(cx+Math.cos(a)*r*50),y=Math.round(cy+Math.sin(a)*r*30);if(b.id[y*b.w+x]!==1||b.id[(y+1)*b.w+x]!==1||b.id[y*b.w+x+1]!==1)continue;put(b,x,y,L.gold[2],1);put(b,x+1,y,L.gold[1],1);put(b,x,y+1,L.gold[0],1)}
  outline(b,L.line);
  return can(b)}
 const CAN={},canvas=k=>CAN[k]||(CAN[k]=build(k));
 const healed=()=>!!(window.SQELDER&&SQELDER.healed&&SQELDER.healed());
 function draw(it,tm){const k=healed()?'well':'sick',X0=it.x*16-OX,Y0=(it.y+(it.h||2))*16-BY;
  g.save();g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(it.x*16+24,(it.y+(it.h||2))*16-2,50,9,0,0,6.283);g.fill();g.restore();
  g.drawImage(canvas(k),X0,Y0);
  const t=tm||0;
  if(k==='sick'){// now and then a pale leaf drifts down from the crown
   for(let q=0;q<2;q++){const c=(t*.22+q*.5)%1,lx=it.x*16+24+Math.sin(q*7.3+Math.floor(t*.22+q*.5)*2.1)*40+Math.sin(c*9)*4,ly=Y0+70+c*58;g.save();g.globalAlpha=Math.min(1,(1-c)*3);g.fillStyle='#9ea684';g.fillRect(Math.round(lx),Math.round(ly),2,1);g.fillStyle='#bac0a2';g.fillRect(Math.round(lx),Math.round(ly)-1,1,1);g.restore()}}
  else{const s=.5+.5*Math.sin(t*1.6+it.x);if(s>.85){g.save();g.globalAlpha=(s-.85)/.15*.5;g.fillStyle='#fff8c8';const p=[[it.x*16+10,Y0+40],[it.x*16+44,Y0+30],[it.x*16+26,Y0+18]][Math.floor(t/4)%3];g.fillRect(p[0],p[1],2,2);g.restore()}}}
 SQFURN.wrap('300 the Elder Tree',next=>function(it,tm){if(it&&it.t==='lm'&&it.k==='elder'){try{draw(it,tm)}catch(e){self.SQERR&&SQERR(e,'300-1')}return}return next.apply(this,arguments)});
 // ---------- name icons over heads (preview: a leaf, or a golden-leaved tree) ----------
 const icon=(rows,map)=>{const c=document.createElement('canvas');c.width=rows[0].length;c.height=rows.length;const x=c.getContext('2d');rows.forEach((row,j)=>{for(let i=0;i<row.length;i++){const ch=row[i];if(map[ch]){x.fillStyle=map[ch];x.fillRect(i,j,1,1)}}});return c};
 // a leaf (11 x 11) and a golden-leaved tree like the game's own (11 x 13): K outline, then dark to light
 const LEAFI=icon(['....KKKKK..','...KLLLLDK.','..KLLLLDGK.','..KLLLDGGK.','.KLLLDGGGK.','.KLLDGGGGK.','.KLDGGGGK..','.KGGGGKK...','KSKKKK.....','SK.........'],{K:'#0e2a14',S:'#5e3a1c',D:'#2e7a34',G:'#5cb848',L:'#a8e878'});
 const TREEI=icon(['...KKKKK...','..KLLYYYK..','.KLLWYYOOK.','.KLYYOOORK.','.KRRRORRRK.','KLYYORYYOOK','KYYOOYYOORK','KYOORYOORRK','.KKKTBbKKK.','...KTBbK...','...KTBbK...','..KTTBbbK..','...KKKKK...'],{K:'#3a2008',W:'#fffbe0',L:'#fbe57a',Y:'#f2c434',O:'#d69222',R:'#a86a14',T:'#b88a52',B:'#8a5a2a',b:'#5e3a1c'});
 window.SQELDER={canvas,draw,LEAFI,TREEI,healed:()=>false};
})();
