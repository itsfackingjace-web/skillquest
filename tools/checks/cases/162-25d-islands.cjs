// 294: islands (region rooms drawn by drawRoom) are 3D in the 2.5D view too: their trees and rocks become 3D models,
// monsters and you stand as cards; going home goes back to Hollow's 3D. (Dec 2: islands were all 2D.)
module.exports={name:'2.5D view on islands: trees, rocks, monsters and you are in 3D there too',
 init:()=>{try{localStorage.setItem('sq_25d','1')}catch(e){}},
 async run(p,t){await p.waitForTimeout(2500);
  const go=async id=>{await p.evaluate(id=>{routeOpen=()=>true;routeGo(id)},id);
   return p.waitForFunction(id=>curRegion()===id&&!(typeof TRAVEL!=='undefined'&&TRAVEL),id,{timeout:40000}).then(()=>true).catch(()=>false)};
  t(await go('briarwood'),'never arrived on Briarwood');await p.waitForTimeout(1500);
  const r=await p.evaluate(()=>{const s=SQ25D.state(),c=SQ25D.cards();return{room:SQ25D.room(),on:SQ25D.on(),cards:c.length,me:c.filter(c=>c.e&&c.e[1]===3).length,vox:s.voxels,thk:s.thk,gl:SQ25D.glErrors()}});
  t(r.room&&r.on,'the island is not drawn in 3D: '+JSON.stringify(r));
  t(r.me===1,'you are not a standing card on the island: '+JSON.stringify(r));
  t(r.vox>0,'no tree or rock on the island became a 3D model: '+JSON.stringify(r));
  t(r.thk>=1,'you were not drawn as a thick sprite on the island: '+JSON.stringify(r));
  t(!r.gl.length,'GL errors on the island: '+r.gl.join());
  t(await go('hollow'),'never got back to Hollow');await p.waitForTimeout(1200);
  const h=await p.evaluate(()=>({room:SQ25D.room(),on:SQ25D.on(),cards:SQ25D.cards().length}));
  t(!h.room&&h.on&&h.cards>0,'Hollow is not 3D again after the trip: '+JSON.stringify(h))}};
