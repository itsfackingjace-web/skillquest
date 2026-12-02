// ---- 304. Cave, mine and dungeon entrances, redrawn by hand (window.SQENT) ----
// Dec 1 (Jace): "currently cave, mine, and dungeon entrances look AI AF". The island caves and mines (093's icvdoor) were a flat grey
// slab with a black rectangle in it, and the Hollow caves (054's e54Cave) a ring of noisy shaded spheres. They are all redrawn here as
// plain pixel art in the game's GBA style: a rock hill lit from the upper left in flat bands (a cap of grass, snow, moss or ash, ledges
// of rock with a light top edge and a dark crevice under it, the shadow side one shade darker), a 1 px outline, and the opening as a
// clean dark arch with the ground running into it. No dithering noise, no soft glows.
//   cave   rock hill (grass, snow or sand cap): Slime Caverns, Frostvein Cave, Howling Cavern, hidden caves, made islands' caves
//   ice    Frostfang Den: snow cap, ice ledges, icicles over the arch
//   sea    the Drowned Grotto: wet rock with weed, foam where it meets the water
//   mine   a timber frame (posts, lintel, braces), rails running in, a lantern; Deep Vein mines have nuggets of their ore in the rock
//   lava   Cinderdeep: basalt with glowing cracks and a red floor inside
//   roots  Thornroot Hollow: an earth mound with moss, two roots arching over the hole, mushrooms
// The art is built once per look into a canvas (1 texel = 1 world pixel), 48 x 52 with the entrance tile at (16..32, 36..52), and a
// few pixels animate on top (the lantern, the lava cracks, the foam, a glint on ore). This file sits before 111d so a Dev Suite prop
// look for an entrance (r:icvdoor:<kind>) still wins. The Sunken Tomb and Scorpion Hollow (054's e54Tomb / e54Ruin) are redrawn too.
(()=>{
 const hx=h=>{const n=parseInt(h.slice(1),16);return(0xff000000|((n&255)<<16)|(n&0xff00)|(n>>16))>>>0};
 const P=a=>a.map(hx);
 // palettes, dark -> light
 const PAL={
  rock:P(['#241c20','#3a2f33','#54484a','#6e6264','#8c8084','#aca0a2']),
  slate:P(['#1e2028','#30333e','#464a58','#5e6474','#7a8292','#9aa2b2']),
  earth:P(['#22170f','#3a2818','#543a22','#6e4e30','#8a6640','#a68252']),
  basalt:P(['#141012','#221b1e','#33292d','#463a3e','#5a4c50','#706266']),
  wet:P(['#101a1c','#1a2a2c','#28403e','#365652','#4a6e66','#62887c']),
  ice:P(['#1c2a44','#2c4064','#40598a','#5c7cb0','#86a6d4','#b6d0f0']),
  sand:P(['#5e3e1e','#7e5a2e','#9c7440','#b88e56','#d2aa70','#e8c690']),
  wood:P(['#2a1a0e','#4a2e16','#6c4422','#8e5e30','#b07c42','#d09c5c'])};
 const CAP={grass:P(['#1e3a1a','#2e5a26','#3e7a32','#56983e','#76b452']),snow:P(['#5a6c8a','#8a9cbc','#b8c8e0','#dce6f4','#ffffff']),
  moss:P(['#1a2e14','#284a1e','#386628','#4e8234','#6aa044']),ash:P(['#2c2628','#463e40','#625858','#807474','#9e9290']),
  sand:P(['#7e5a2e','#9c7440','#c09a62','#dcb87c','#f0d29a'])};
 const OUT=hx('#140e12'),VOID=hx('#0b080c');
 const buf=(w,h)=>({w,h,d:new Uint32Array(w*h),k:new Uint8Array(w*h)});
 const put=(b,x,y,c,k)=>{x|=0;y|=0;if(x<0||y<0||x>=b.w||y>=b.h)return;b.d[y*b.w+x]=c;b.k[y*b.w+x]=k||1};
 const at=(b,x,y)=>x<0||y<0||x>=b.w||y>=b.h?0:b.k[y*b.w+x];
 const rect=(b,x0,y0,w,h,c,k)=>{for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)put(b,x,y,c,k)};
 function outline(b,col,skip){const add=[];for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){if(at(b,x,y))continue;
   for(const[a,c]of[[0,1],[1,0],[-1,0],[0,-1]]){const k=at(b,x+a,y+c);if(k&&!(skip&&skip.has(k))){add.push(x,y);break}}}for(let i=0;i<add.length;i+=2)put(b,add[i],add[i+1],col,9)}
 const canvasOf=(b,s)=>{s=s||1;const c=document.createElement('canvas');c.width=b.w*s;c.height=b.h*s;const x=c.getContext('2d'),im=x.createImageData(b.w,b.h);new Uint32Array(im.data.buffer).set(b.d);
   if(s===1){x.putImageData(im,0,0);return c}const t=document.createElement('canvas');t.width=b.w;t.height=b.h;t.getContext('2d').putImageData(im,0,0);x.imageSmoothingEnabled=false;x.drawImage(t,0,0,b.w*s,b.h*s);return c};
 // ---------- the hill ----------
 // top(x): the hill's outline, stepped every 2 px so it reads as blocky rock, not a smooth curve
 const W0=48,H0=52,BASE=51,DX=16,DY=36;
 function hillTop(x,o){let t=99;for(const[cx,cy,w]of o.bumps){const u=(x-cx)/w;if(Math.abs(u)<1)t=Math.min(t,cy+Math.round(u*u*(BASE-cy)*.9))}return t}
 function hill(b,o){const F=o.face,Cp=o.cap,top=[];for(let x=0;x<W0;x++){let t=99;for(let s=0;s<2;s++)t=Math.min(t,hillTop(x-(x&1)+s,o));top[x]=t}
  // the sides come down steep to the ground, the feet a little wider
  for(let x=0;x<W0;x++){const t=top[x];if(t>=BASE)continue;for(let y=t;y<=BASE;y++)put(b,x,y,F[3],1)}
  // ledges: a light top edge, the band, a dark crevice under it; the right third (away from the light) one shade darker
  const LED=o.ledges||[22,29,36,43];
  const seg=(x,j)=>Math.floor((x+j*5+o.seed*3)/(7+(j*3+o.seed)%4)),off=(x,j)=>((seg(x,j)*37+j*11+o.seed*7)%3)-1,ly=(x,j)=>LED[j]+off(x,j);
  for(let x=0;x<W0;x++){const t=top[x];if(t>=BASE)continue;const sideLt=x<o.lit?1:x>o.shade?-1:0;
   for(let y=t;y<=BASE;y++){let s=3+sideLt;
    for(let j=0;j<LED.length;j++){const v=ly(x,j);if(y===v)s=1;else if(y===v+1)s=4+sideLt;
     // where a ledge steps up or down, a short dark joint between the two heights
     if(x>0){const u=ly(x-1,j);if(u!==v&&y>Math.min(u,v)&&y<=Math.max(u,v))s=1}}
    if(o.cracks&&o.cracks.some(([cx,y0,y1])=>x===cx&&y>=y0&&y<=y1))s=1;
    if(y===BASE)s=Math.min(s,2);put(b,x,y,F[Math.max(0,Math.min(5,s))],1)}}
  // the cap: a band over the top with a light top line and drips hanging down
  if(Cp){for(let x=0;x<W0;x++){const t=top[x];if(t>=BASE-6)continue;const sl=Math.max(Math.abs(t-(top[x-1]??t)),Math.abs(t-(top[x+1]??t)));
    const n=sl>4?1:sl>2?2:o.capH+((x*7+o.seed)%5===0?2:(x*3+o.seed)%4===0?1:0);
    for(let k=0;k<n;k++){const y=t+k;let s=k===0?4:k===1?3:k<n-1?2:1;if(x>o.shade&&k>0)s=Math.max(0,s-1);put(b,x,y,Cp[s],2)}}}
  return top}
 // the arch: a dark opening with a round top; rim lit on its upper left; the ground running in at the bottom
 function arch(b,o){const{cx,w,top}=o,r=w/2,cy=top+r,inside=(x,y)=>{if(y<top||y>BASE)return false;if(Math.abs(x+.5-cx)>r)return false;if(y<cy){const dx=x+.5-cx,dy=y+.5-cy;return dx*dx+dy*dy<=r*r}return true};
  // rim: the stone just outside the opening
  for(let y=top-2;y<=BASE;y++)for(let x=Math.floor(cx-r-2);x<=cx+r+2;x++){if(inside(x,y)||!at(b,x,y))continue;let near=false;for(const[a,c]of[[1,0],[-1,0],[0,1],[1,1],[-1,1]])if(inside(x+a,y+c))near=true;
   if(near&&o.rim)put(b,x,y,x<cx?o.rim[1]:o.rim[0],1)}
  for(let y=top;y<=BASE;y++)for(let x=Math.floor(cx-r);x<=cx+r;x++){if(!inside(x,y))continue;let c=o.dark[0];const fromTop=y-top;
   if(fromTop<2)c=o.dark[0];else c=o.dark[1];if(x<cx-r+2&&y>cy-1)c=o.dark[2]||c;// the lit inner wall on the left
   const fl=o.floor;if(fl){const d=BASE-y;if(d<fl.length)c=fl[d]}put(b,x,y,c,3)}
  return inside}
 // a boulder: an oval lit from the upper left in three flat shades
 function boulder(b,cx,cy,rx,ry,F,k){for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){const u=(x+.5-cx)/rx,v=(y+.5-cy)/ry;if(u*u+v*v>1||y>BASE)continue;
   const l=-u*.6-v*.8;put(b,x,y,F[l>.45?4:l>-.2?3:2],k||1)}}
 // a few pebbles and tufts at the feet
 function feet(b,o){for(const[x,y,w]of o.pebbles||[]){const F=o.peb;rect(b,x,y,w,2,F[2],4);for(let a=0;a<w;a++)put(b,x+a,y,F[a===0?4:3],4);put(b,x+w-1,y+1,F[1],4)}
  for(const[x,y]of o.tufts||[]){const G=o.tuft;put(b,x,y,G[3],5);put(b,x+2,y,G[3],5);put(b,x+1,y-1,G[4],5);put(b,x+1,y,G[2],5)}}
 // ---------- the looks ----------
 const BUMPS=[[14,14,15],[27,7,13],[37,15,12]];
 const LOOK={};
 function cave(cap){const b=buf(W0,H0),capP=cap==='snow'?CAP.snow:cap==='sand'?CAP.sand:CAP.grass,face=cap==='snow'?PAL.slate:cap==='sand'?PAL.sand:PAL.rock;
  hill(b,{face,cap:capP,capH:4,bumps:BUMPS,lit:12,shade:33,seed:3});boulder(b,4,47,5,4.5,face);boulder(b,43,48,5,3.5,face);
  arch(b,{cx:24,w:14,top:29,dark:[VOID,hx('#120d12'),hx('#1c151a')],rim:[face[2],face[4]],floor:[hx('#2a2018'),hx('#1e1712'),hx('#161012')]});
  outline(b,OUT,new Set([3]));feet(b,{pebbles:[[11,50,2],[36,50,2]],peb:face,tufts:cap==='grass'?[[1,51],[35,51],[44,50]]:[],tuft:CAP.grass});return b}
 function ice(){const b=buf(W0,H0),F=PAL.ice;
  hill(b,{face:F,cap:CAP.snow,capH:5,bumps:BUMPS,lit:12,shade:33,seed:5,ledges:[21,30,39],cracks:[[10,22,29],[17,31,38],[34,22,29],[40,31,38],[28,40,47],[7,40,47]]});
  const inside=arch(b,{cx:24,w:14,top:29,dark:[hx('#060a16'),hx('#0c1426'),hx('#16223a')],rim:[F[3],F[5]],floor:[hx('#2c4064'),hx('#1c2a44'),hx('#121c30')]});
  // icicles hanging into the arch
  for(const[x,l]of[[19,4],[21,6],[23,3],[25,7],[27,4],[29,3]]){let y=29;while(y<40&&!inside(x,y))y++;for(let k=0;k<l;k++)put(b,x,y+k,k<l-2?CAP.snow[3]:CAP.snow[2],6);if(l>4)put(b,x+1,y,CAP.snow[2],6)}
  outline(b,hx('#0e1626'),new Set([3,6]));feet(b,{pebbles:[[3,48,4],[40,48,4]],peb:F});return b}
 function sea(){const b=buf(W0,H0),F=PAL.wet;
  hill(b,{face:F,cap:CAP.moss,capH:2,bumps:[[13,16,14],[26,9,13],[37,17,12]],lit:12,shade:33,seed:7,ledges:[23,31,39],cracks:[[8,24,30],[39,24,30],[12,40,46]]});
  // weed on the wet rock
  for(const[x,y,n]of[[5,40,3],[9,33,2],[38,34,3],[42,42,2],[33,46,3],[13,46,2]])for(let k=0;k<n;k++){put(b,x,y+k,CAP.moss[k?2:3],7);if(k===n-1)put(b,x+1,y+k,CAP.moss[1],7)}
  arch(b,{cx:24,w:14,top:30,dark:[hx('#041012'),hx('#08191b'),hx('#0f2a2a')],rim:[F[2],F[4]],floor:[hx('#1a5a60'),hx('#12444a'),hx('#0c3036'),hx('#08222a')]});
  outline(b,hx('#081012'),new Set([3]));return b}
 function mine(ore,cap){const b=buf(W0,H0),F=PAL.earth,Wd=PAL.wood,Cp=cap==='snow'?CAP.snow:cap==='ash'?CAP.ash:CAP.grass;
  hill(b,{face:F,cap:Cp,capH:cap==='snow'?4:3,bumps:[[12,17,14],[25,10,14],[37,14,13]],lit:12,shade:33,seed:11,ledges:[21,28,35,42]});
  boulder(b,43,48,5,3.5,F);
  // the opening: square, the floor running in, two rail ends at the threshold
  rect(b,18,30,12,22,VOID,3);for(let y=46;y<52;y++)for(let x=18;x<30;x++)put(b,x,y,[hx('#140d09'),hx('#1a120c'),hx('#22170e'),hx('#2c1e12'),hx('#36261a'),hx('#2c1e12')][y-46],3);
  for(let y=47;y<52;y++){const c=y<49?hx('#4a4a54'):hx('#7a7a86');put(b,21,y,c,3);put(b,26,y,c,3)}for(const y of[48,50])for(let x=20;x<=27;x++)if(x!==21&&x!==26)put(b,x,y,Wd[y<50?1:2],3);
  // posts
  for(const px of[15,30]){for(let y=29;y<=BASE;y++){put(b,px,y,Wd[4],8);put(b,px+1,y,Wd[3],8);put(b,px+2,y,Wd[2],8)}for(const y of[34,41,47])put(b,px+1,y,Wd[2],8)}
  // lintel with end grain and two pegs
  for(let x=12;x<36;x++)for(let y=25;y<30;y++){let s=y===25?5:y===29?1:3;if(y===27&&(x*5)%7===0)s=2;put(b,x,y,Wd[s],8)}
  for(const ex of[12,34]){rect(b,ex,26,2,3,Wd[1],8);put(b,ex+(ex<20?1:0),27,Wd[4],8)}put(b,16,27,Wd[1],8);put(b,31,27,Wd[1],8);
  // knee braces
  for(let k=0;k<3;k++){put(b,18+k,30+(2-k),Wd[4],8);put(b,29-k,30+(2-k),Wd[3],8)}
  // the lantern hook (the lantern itself is drawn live so it can flicker)
  put(b,34,30,Wd[1],8);put(b,34,31,hx('#2a2a30'),8);
  // a mine cart on the left, full of ore (stone in a plain mine)
  const O=ore?P(ore):PAL.rock.slice(2);const M=P(['#24242c','#3c3c48','#5a5a68','#7e7e8e','#a4a4b4']);
  for(const[x,y,c]of[[3,40,2],[5,39,3],[7,40,2],[9,39,3],[11,40,1],[4,39,1],[8,38,3],[6,40,1],[10,40,2]])put(b,x,y,O[Math.min(O.length-1,c)],12);
  for(let y=41;y<47;y++){const i=y-41,x0=2+(i>3?1:0),x1=13-(i>3?1:0);for(let x=x0;x<=x1;x++){let s=y===41?4:y===46?1:x===x0?3:x===x1?1:2;if(y===43&&x>x0&&x<x1)s=1;put(b,x,y,M[s],12)}}
  for(const wx of[4,10]){put(b,wx,47,M[0],12);put(b,wx+1,47,M[0],12);put(b,wx,48,M[0],12);put(b,wx+1,48,M[1],12)}
  for(let x=1;x<15;x++)put(b,x,49,hx('#5a5a66'),12);
  // a Deep Vein mine: nuggets of its ore in the rock
  if(ore){for(const[x,y]of NUG){put(b,x,y,O[1],10);put(b,x+1,y,O[2],10);put(b,x,y+1,O[0],10);put(b,x+1,y+1,O[1],10);put(b,x+2,y+1,O[2],10);put(b,x+1,y-1,O[3],10)}}
  outline(b,OUT,new Set([3]));feet(b,{tufts:cap==='grass'?[[44,51]]:[],tuft:CAP.grass});return b}
 const NUG=[[6,25],[40,27],[39,38],[9,33],[37,20]];
 const line=(x0,y0,x1,y1,cb)=>{const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));for(let t=0;t<=n;t++)cb(Math.round(x0+(x1-x0)*t/n),Math.round(y0+(y1-y0)*t/n),t,n)};
 // the lava cracks: jagged lines running out from the arch (their pixels, for the live glow)
 const LAVA=[[[17,33],[14,31],[12,28],[9,27],[7,24]],[[17,40],[13,41],[11,44],[7,45],[5,48]],[[31,32],[34,30],[36,27],[39,25],[40,22]],[[31,42],[35,41],[38,43],[41,42]],[[24,28],[23,25],[25,21],[24,18]]];
 const LAVAPX=[];for(const pts of LAVA)for(let i=0;i<pts.length-1;i++)line(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],(x,y,t,n)=>{if(!LAVAPX.some(q=>q[0]===x&&q[1]===y))LAVAPX.push([x,y,i])});
 function lava(){const b=buf(W0,H0),F=PAL.basalt;
  hill(b,{face:F,cap:CAP.ash,capH:3,bumps:BUMPS,lit:12,shade:33,seed:13,ledges:[22,30,38,45]});boulder(b,4,47,5,4.5,F);boulder(b,43,48,5,3.5,F);
  const inside=arch(b,{cx:24,w:14,top:29,dark:[hx('#0a0506'),hx('#140808'),hx('#1e0c0a')],rim:[F[2],F[4]],floor:[hx('#8a2a0c'),hx('#5a1808'),hx('#3a0e06'),hx('#220806')]});
  // a hot rim round the opening, and the cracks (dark red; the live glow lights them)
  for(let y=26;y<=BASE;y++)for(let x=14;x<=34;x++){if(inside(x,y)||at(b,x,y)!==1)continue;let n=false;for(const[a,c]of[[1,0],[-1,0],[0,1],[0,-1]])if(inside(x+a,y+c))n=true;if(n)put(b,x,y,hx(y>44?'#c84018':'#7a2410'),1)}
  for(const[x,y]of LAVAPX)if(at(b,x,y)===1)put(b,x,y,hx('#6a1c0c'),1);
  outline(b,hx('#0a0608'),new Set([3]));return b}
 function roots(){const b=buf(W0,H0),F=PAL.earth,R=PAL.wood;
  hill(b,{face:F,cap:CAP.moss,capH:5,bumps:[[13,15,15],[26,9,13],[37,16,12]],lit:12,shade:33,seed:17,ledges:[24,33,42]});boulder(b,4,48,4,3.5,F);
  const inside=arch(b,{cx:24,w:14,top:31,dark:[VOID,hx('#120d0c'),hx('#1c1410')],rim:[F[1],F[3]],floor:[hx('#2e2a18'),hx('#22201a'),hx('#181412')]});
  // two thick roots climbing out of the ground and over the hole, lit along their top
  const brush=(pts,r)=>{for(let i=0;i<pts.length-1;i++)line(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],(x,y)=>{for(let b2=-r;b2<=r;b2++)for(let a=-r;a<=r;a++){if(a*a+b2*b2>r*r+.5)continue;const X=x+a,Y=y+b2;if(inside(X,Y))continue;const s=b2<=-r+.5?4:b2>=r-.5?1:a<0?3:2;put(b,X,Y,R[s],11)}})};
  brush([[9,51],[10,45],[12,39],[15,33],[19,29],[24,27],[29,28],[32,31]],1.6);brush([[40,51],[38,45],[36,39],[33,33],[29,29]],1.6);brush([[6,51],[5,47],[7,44]],1);brush([[44,51],[45,47],[43,45]],1);
  for(const[x,l]of[[19,5],[22,3],[26,6],[29,4]]){let y=30;while(y<42&&!inside(x,y))y++;for(let k=0;k<l;k++)put(b,x+(k>2?1:0),y+k,R[2],12)}
  // mushrooms at the feet
  for(const[x,y]of[[13,50],[36,50]]){put(b,x,y,hx('#e8dcc8'),13);put(b,x,y+1,hx('#c8bca8'),13);put(b,x-1,y-1,hx('#a82818'),13);put(b,x,y-1,hx('#e85040'),13);put(b,x+1,y-1,hx('#a82818'),13);put(b,x,y-2,hx('#c83828'),13);put(b,x-1,y-2,hx('#f0e0d0'),13)}
  outline(b,OUT,new Set([3]));return b}
 const ORE={ore:['#3a1810','#7a3c22','#b8703e','#f0b080'],gold:['#5a3a08','#b08010','#f0c838','#fff2a8'],mith:['#1a2468','#3048b0','#6a8cf8','#d0dcff'],adam:['#0c3a20','#1e8c4c','#48c070','#c0f8d0']};
 function look(k){if(LOOK[k])return LOOK[k];let b;
  if(k==='ice')b=ice();else if(k==='sea')b=sea();else if(k==='lava')b=lava();else if(k==='roots')b=roots();else if(k.startsWith('mine')){const[,o,c]=k.split('/');b=mine(ORE[o],c)}else b=cave(k.slice(5)||'grass');
  return LOOK[k]={c:canvasOf(b),c2:canvasOf(b,2),b}}
 // ---------- the Sunken Tomb (64 x 60, its door tile at 24..40, 44..60) and Scorpion Hollow (96 x 60, door tile at 40..56, 44..60) ----------
 const STONE=P(['#4a2e14','#7a5428','#a07438','#c0924e','#dab070','#f0cc94']),SANDP=P(['#a8783e','#c09050','#d8aa66','#ecc482']);
 // brick courses: a dark mortar line, a light top row, staggered joints; the right side one shade darker
 function bricks(b,x0,x1,y,row,h,shadeFrom,k){for(let x=x0;x<=x1;x++){const off=row%2?5:0,joint=(x+off)%10===0;for(let j=0;j<h;j++){let s=j===0?1:j===1?4:3;if(joint&&j>0)s=1;if(x>=shadeFrom&&s>1)s--;if(j===h-1&&s>2)s=2;put(b,x,y+j,STONE[s],k||1)}}}
 // steps going down into the dark: the nearer a step, the lighter; each a lit tread over a darker riser
 function steps(b,x0,x1,y0,y1){const n=Math.ceil((y1-y0+1)/4);for(let y=y0;y<=y1;y++){const i=y-y0,st=Math.floor(i/4),f=i%4,d=st/(n-1||1);for(let x=x0;x<=x1;x++){let c=f===0?STONE[Math.round(1+d*4)]:f===1?STONE[Math.round(d*3)]:STONE[Math.max(0,Math.round(d*3)-1)];if(st===0&&f>0)c=VOID;if(x===x1&&f>0)c=STONE[0];put(b,x,y,c,3)}}}
 function drift(b,cx,cy,rx,ry){for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){const u=(x+.5-cx)/rx,v=(y+.5-cy)/ry;if(u*u+v*v>1||v>.3)continue;put(b,x,y,SANDP[v<-.55?3:u<0?2:1],5)}}
 function tomb(){const b=buf(64,60);
  // plinth, two steps
  for(let x=3;x<=60;x++)for(let y=52;y<60;y++)put(b,x,y,STONE[y===52?5:y<57?3:2],1);for(let x=7;x<=56;x++)for(let y=48;y<52;y++)put(b,x,y,STONE[y===48?5:y===51?2:4],1);
  // battered walls in brick courses
  for(let row=0,y=14;y<48;row++,y+=6){const t=(y-14)/34,xa=Math.round(12-t*3),xb=Math.round(51+t*3);bricks(b,xa,xb,y,row,Math.min(6,48-y),44)}
  // cornice and capstone
  for(let x=6;x<=57;x++)for(let y=8;y<14;y++)put(b,x,y,STONE[y===8?5:y===13?1:y<11?4:3],1);for(let x=12;x<=51;x++)put(b,x,14,STONE[1],1);
  for(let x=20;x<=43;x++)for(let y=3;y<8;y++)put(b,x,y,STONE[y===3?5:y===7?1:x>38?3:4],1);for(let x=26;x<=37;x++)for(let y=0;y<3;y++)put(b,x,y,STONE[y===0?5:4],1);
  // pillars with capitals and bases
  for(const px of[17,41]){for(let y=15;y<48;y++)for(let x=px;x<px+6;x++)put(b,x,y,STONE[x<px+2?5:x<px+5?4:2],1);for(let x=px-1;x<px+7;x++){put(b,x,15,STONE[5],1);put(b,x,16,STONE[2],1);put(b,x,46,STONE[4],1);put(b,x,47,STONE[2],1)}}
  // the lintel with a carved eye
  for(let x=23;x<=40;x++)for(let y=17;y<22;y++)put(b,x,y,STONE[y===17?5:y===21?1:4],1);
  for(const[x,y,c]of[[29,19,0],[34,19,0],[30,18,0],[31,18,0],[32,18,0],[33,18,0],[30,20,0],[31,20,0],[32,20,0],[33,20,0],[30,19,5],[31,19,0],[32,19,0],[33,19,5]])put(b,x,y,c===5?hx('#f8f0e0'):STONE[0],1);
  // the doorway and steps going down
  rect(b,25,22,14,22,VOID,3);steps(b,25,38,44,59);for(let y=22;y<60;y++){put(b,24,y,STONE[1],1);put(b,39,y,STONE[2],1)}
  // sand banked against the base
  drift(b,7,59,9,5);drift(b,57,59,8,4);drift(b,14,60,5,3);
  outline(b,hx('#3a2410'),new Set([3]));return b}
 function ruin(){const b=buf(96,60);
  // a broken wall: courses of brick, whole bricks missing along the top, two places where it has fallen further
  const topAt=x=>{const c=Math.floor((x-8)/10);let t=[12,10,17,22,13,9,9,11,24,15][c]??14;if(x>=40&&x<=56)t=Math.min(t,10);return t};
  for(let row=0,y=10;y<55;row++,y+=5)for(let x=8;x<=88;x++){if(y<topAt(x)-1)continue;const off=row%2?5:0,joint=(x+off)%10===0;for(let j=0;j<5;j++){const Y=y+j;if(Y<topAt(x))continue;let s=j===0?1:j===1?4:3;if(joint&&j>0)s=1;if(x>78&&s>1)s--;if(Y===topAt(x))s=5;put(b,x,Y,STONE[s],1)}}
  // base course, a little wider
  for(let x=6;x<=90;x++)for(let y=55;y<60;y++)put(b,x,y,STONE[y===55?5:y===59?1:3],1);
  // the arch: wedge stones round the opening, a keystone, steps going down into the dark
  const cx=48,cy=31,ri=7,ro=12;
  for(let y=cy-ro;y<60;y++)for(let x=cx-ro;x<=cx+ro;x++){const dx=x+.5-cx,dy=y+.5-cy,d=dy<0?Math.hypot(dx,dy):Math.abs(dx);if(d>ro)continue;
   if(d<ri){continue}const a=Math.atan2(dy,dx),wedge=dy<0?Math.floor((a+Math.PI)/(Math.PI/7)):Math.floor((y-cy)/5)+20,edge=dy<0?(((a+Math.PI)/(Math.PI/7))%1)<.16:(y-cy)%5===0;
   let s=d<ri+1.5?5:dx<0?4:3;if(edge)s=1;if(wedge===3&&dy<-ri)s=5;put(b,x,y,STONE[s],1)}
  for(let y=cy-ri;y<60;y++)for(let x=cx-ri;x<=cx+ri;x++){const dx=x+.5-cx,dy=y+.5-cy;if(dy<0&&dx*dx+dy*dy>ri*ri)continue;if(Math.abs(dx)>ri)continue;put(b,x,y,VOID,3)}
  steps(b,cx-ri,cx+ri-1,45,59);
  // fallen blocks and sand at the foot
  for(const[x,y,w,h]of[[12,51,6,4],[74,52,7,4],[82,54,5,3],[21,55,4,3]]){for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(b,x+i,y+j,STONE[j===0?5:i===w-1?2:3],4)}
  drift(b,16,60,10,4);drift(b,80,60,11,4);drift(b,32,60,6,2.5);drift(b,64,60,6,2.5);
  outline(b,hx('#3a2410'),new Set([3]));return b}
 const BIG={};const big=k=>BIG[k]||(BIG[k]=(b=>({c:canvasOf(b),c2:canvasOf(b,2)}))(k==='tomb'?tomb():ruin()));
 // which look an island entrance gets
 function styleOf(kind){const I=(window.SQICV||{})[kind]||{};if(I.mine){const dv=window.SQDEEP&&SQDEEP.DV&&SQDEEP.DV[kind];return'mine/'+(dv?dv.ore:'-')+'/'+(I.rg==='ironcrest'?'snow':I.rg==='ashfall'?'ash':'grass')}
  if(kind==='aflava'||I.rg==='ashfall'&&I.cavey)return'lava';if(kind==='bwroot'||I.vines)return'roots';
  const f=I.floor&&I.floor[0];if(f==='#c8a870')return'cave-sand';if(I.rg==='ironcrest'||f==='#7c8ea0')return'cave-snow';return'cave-grass'}
 // ---------- drawing ----------
 function draw(k,x0,y0,tm){const L=look(k),X=x0-DX,Y=y0-DY;try{shd(x0+8,y0+15,40)}catch(e){/*quiet*/}g.drawImage(L.c,X,Y);
  if(k.startsWith('mine')){// the lantern: a little cage with a flame that flickers
   const fl=Math.sin(tm*9)+Math.sin(tm*13.7)>.4;Rg(X+33,Y+32,3,4,'#241810');Rg(X+34,Y+33,1,2,fl?'#ffe080':'#f0a030');Rg(X+33,Y+31,3,1,'#4a3a2a');
   if(k.split('/')[1]!=='-'){// a glint that hops between the ore nuggets
    const S=NUG,i=Math.floor(tm*.7)%S.length,ph=(tm*.7)%1;if(ph<.35){const[x,y]=S[i];g.fillStyle='#ffffff';g.fillRect(X+x+1,Y+y-2,1,1);if(ph>.1&&ph<.25){g.fillRect(X+x,Y+y-2,1,1);g.fillRect(X+x+2,Y+y-2,1,1);g.fillRect(X+x+1,Y+y-3,1,1);g.fillRect(X+x+1,Y+y-1,1,1)}}}}
  else if(k==='lava'){// glowing cracks: steady, with a slow pulse of the brightest pixels
   for(const[x,y,i]of LAVAPX){const w=Math.sin(tm*2.4-i*1.1);g.fillStyle=w>.55?'#ffc050':w>-.2?'#f07028':'#c84018';g.fillRect(X+x,Y+y,1,1)}
   // an ember now and then, rising out of the opening
   const e=(tm*.6)%1;if(e<.8){g.fillStyle=e<.5?'#ffb040':'#c84018';g.fillRect(X+22+Math.round(Math.sin(tm*3)*2),Y+44-Math.round(e*16),1,1)}}
  else if(k==='sea'){// foam where the rock meets the water
   const s=Math.floor(tm*4)%4;g.fillStyle='#d8f0f0';for(let x=0;x<48;x+=4){const xx=x+((x>>2)+s)%4;if(xx>=17&&xx<=31)continue;g.fillRect(X+xx,Y+51,2,1)}
   g.fillStyle='rgba(216,240,240,.55)';for(let x=2;x<48;x+=6){const xx=x+(s*2)%6;if(xx>=17&&xx<=31)continue;g.fillRect(X+xx,Y+52,1,1)}}}
 // island entrances (093's icvdoor, 117's made-island caves): our look unless a Dev Suite look is published for it (111d wraps outside us)
 SQFURN.wrap('304 entrances',next=>function(it,tm){if(it&&it.t==='icvdoor'){try{draw(styleOf(it.kind),it.x*16,it.y*16,tm||0);return}catch(e){self.SQERR&&SQERR(e,'304-1')}}return next.apply(this,arguments)});
 // the Hollow caves (054's e54DrawCave: the Slime Caverns, Frostfang Den, the Drowned Grotto)
 if(typeof e54DrawCave==='function'){const _dc=e54DrawCave;e54DrawCave=function(kind,x0,y0){try{const tm=performance.now()/1000;draw(kind==='ice'?'ice':kind==='sea'?'sea':'cave-grass',x0,y0,tm);return}catch(e){self.SQERR&&SQERR(e,'304-2')}return _dc.apply(this,arguments)}}
 if(typeof e54DrawTomb==='function'){const _dt=e54DrawTomb;e54DrawTomb=function(x0,y0){try{try{shd(x0+8,y0+15,60)}catch(e){/*quiet*/}g.drawImage(big('tomb').c,x0-24,y0-44);return}catch(e){self.SQERR&&SQERR(e,'304-3')}return _dt.apply(this,arguments)}}
 // Scorpion Hollow: 044 draws e54Put(e54Ruin(), ...) at half the canvas size, so it gets the 2x canvas
 if(typeof e54Ruin==='function'){const _er=e54Ruin;e54Ruin=function(){try{return big('ruin').c2}catch(e){self.SQERR&&SQERR(e,'304-4')}return _er.apply(this,arguments)}}
 window.SQENT={look,styleOf,draw,big,PAL,CAP};
})();
