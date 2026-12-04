// Dec 3 (Jace: "lets get 2.5D working on guild islands, indoors, etc"): the 2.5D test view also covers houses, shops, halls,
// yards and dungeons (they used to fall back to 2D), and people and monsters are thick sprites everywhere.
module.exports={name:'2.5D view: rooms, yards and dungeons are 3D too, with thick sprites',init:()=>{try{localStorage.setItem('sq_25d','1')}catch(e){}},
 async run(p,t){await p.waitForTimeout(3000);
  const look=()=>p.evaluate(()=>({id:SCENE&&SCENE.id,on:SQ25D.on(),room:SQ25D.room(),thk:SQ25D.state().thk,gl:SQ25D.glErrors(),failed:SQ25D.state().failed}));
  const go=async f=>{await p.evaluate(f);await p.waitForTimeout(1200);return look()};
  t.eq((await look()).on,true,'the test view is on in Hollow');
  const sm=await go(()=>{enterScene('smith',null,{x:P.x,y:P.y});P.y-=24});
  t(sm.on&&sm.room,'the smithy stayed 2D: '+JSON.stringify(sm));t(sm.thk>=2,'you and the smith are not thick sprites in the smithy: '+JSON.stringify(sm));t.eq(sm.gl,[],'GL errors in the smithy');
  const walls=await p.evaluate(()=>SQ25D.r3().ground.geometry.attributes.position.array.some((v,i,a)=>i%3===1&&v>=31.9&&a[i+1]===32));t(walls,'the smithy has no standing back wall');
  await p.evaluate(()=>{SCENE=null});
  const yd=await go(()=>{enterScene('yard',null,{x:P.x,y:P.y});P.x=SCENE.room.w*8;P.y=SCENE.room.h*8});t(yd.on&&yd.room,'the yard stayed 2D: '+JSON.stringify(yd));t.eq(yd.gl,[],'GL errors in the yard');
  await p.evaluate(()=>{SCENE=null});
  const dn=await go(()=>{const kind=Object.keys(DKIND).find(k=>k.startsWith('dungeon'))||Object.keys(DKIND)[0];SQTEST.goDun(kind,2)});await p.waitForTimeout(800);const dn2=await look();
  t(/^dun_/.test(dn2.id)&&dn2.on&&dn2.room,'the dungeon stayed 2D: '+JSON.stringify(dn2));t.eq(dn2.gl,[],'GL errors in the dungeon');t.eq(dn2.failed,'','the view failed');
  const rock=await p.evaluate(()=>SQ25D.r3().ground.geometry.attributes.position.array.some((v,i)=>i%3===1&&v===12));t(rock,'dungeon rock does not stand up');
 }};
