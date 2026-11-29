// Nov 29 (Jace: "since adding gear upgrades, the sprites for some gear use the old, ai generated sprites rather than sprites i've
// updated in the dev suite", meteorite gear, axes and pickaxes): 274 made a +1/+2/+3 copy's picture (the base item's with a level badge)
// once and kept it, so when the Dev Suite library arrived after that (every publish while playing, every start on a device that
// couldn't store the library) upgraded gear, and used copies of it, kept the old picture. Same for a few other kept pictures.
module.exports={name:'upgraded gear pictures follow Dev Suite sprites that arrive later',async run(p,t){
 const r=await p.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));
  const mag=async url=>{if(!url)return'none';const im=new Image();im.src=url;try{await im.decode()}catch(e){return'bad'}const c=document.createElement('canvas');c.width=16;c.height=16;const x=c.getContext('2d');x.drawImage(im,0,0,16,16);const d=x.getImageData(4,4,1,1).data;return d[0]>240&&d[1]<20&&d[2]>240?'LIB':'old'};
  const keys=['eq_axe9','eq_pick3','eq_mhelm9'],vars=['u1_eq_axe9','u2_eq_pick3','u3_eq_mhelm9'];
  for(const v of vars)inv[v]=1;SQREPAIR.wreg('w9_u1_eq_axe9');inv.w9_u1_eq_axe9=1;
  // the game shows them before the library comes
  const all=[...vars,'w9_u1_eq_axe9'];for(const k of all)iconURL(k);pnOpen=true;ptab=4;rPn();await W(400);for(const k of all)iconURL(k);
  const before=[];for(const k of all)before.push(await mag(iconURL(k)));
  const sp={w:14,h:14,s:2,p:'#ff00ff',d:'0'.repeat(196)},icons={};for(const k of keys)icons[k]=sp;SQA.setLive({v:3,at:1,icons});
  for(const k of all)iconURL(k);await W(400);rPn();await W(200);
  const after=[];for(const k of all)after.push(await mag(iconURL(k)));
  const bag=[];for(const im of pbd.querySelectorAll('[data-k] img')){const k=im.closest('[data-k]').dataset.k;if(all.includes(k))bag.push(k+':'+await mag(im.src))}
  closePanel();return{before,after,bag}});
 t.eq(r.before,['old','old','old','old'],'old pictures before the library');
 t.eq(r.after,['LIB','LIB','LIB','LIB'],'+1/+2/+3 copies and a used +1 take the new sprites');
 t(r.bag.length>=3&&r.bag.every(s=>/:LIB$/.test(s)),'the bag shows them '+JSON.stringify(r.bag))}};
