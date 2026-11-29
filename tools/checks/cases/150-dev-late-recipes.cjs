// Nov 28: Dev Suite tables were filled when their file loaded, so recipes and foods added by later files (deep-sea cooking, meteorite
// and turtle gear, daggers, anvil bows/arrows, the ranger set, cauldron, card frame, blacksmith's bench) were missing from Stats >
// Recipes and the Recipes tab, Balance showed "game: undefined" for some and never applied their XP, and the bows/arrows 273 moved
// out of Fletching still showed there. A device with the library cached must get those numbers at start-up.
const LIB={v:7,at:1,stats:{recipe:{'SM:eq_thelm':{lv:70},'GOODS:eq_rhelm':{lv:3}},food:{cabeel:{heal:4}}},balance:{act:{'BREC:cauldron':7,'COOKS:cabeel':9,'GOODS:eq_rhelm':11,'BREC:table':5}}};
module.exports={name:'Dev Suite lists recipes and foods added by later files',
 init:`try{localStorage.setItem('sq_assets_live',${JSON.stringify(JSON.stringify(LIB))})}catch(e){}`,
 async run(p,t){
 const r=await p.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));
  const R=SQDATA.RREF,keys=Object.keys(R),F=SQA.TABLES.food.keys();
  const g=(L,f)=>L.find(f)||{};
  const o={thelm:keys.includes('SM:eq_thelm'),metbar:keys.includes('SM:metbar'),bowSM:keys.includes('SM:eq_bow1'),frec:keys.filter(k=>/^FREC:/.test(k)),
   rhelm:keys.includes('GOODS:eq_rhelm'),cauldron:keys.includes('BREC:cauldron'),cabeel:keys.includes('COOKS:abeel'),undef:keys.filter(k=>/undefined/.test(k)),helm2:keys.includes('SM:eq_helm2'),
   foodCabeel:F.includes('cabeel'),oa:[SQBAL.OA['COOKS:cabeel'],SQBAL.OA['BREC:cauldron'],SQBAL.OA['GOODS:eq_rhelm']],
   xp:[g(BREC,r=>r.k==='cauldron').xp,g(COOKS,r=>r.ck==='cabeel').xp,g(GOODS,r=>r.k==='eq_rhelm').xp,g(BREC,r=>r.k==='table').xp],
   lv:[g(SM,r=>r.k==='eq_thelm').lv,g(GOODS,r=>r.k==='eq_rhelm').req],heal:g(FOODS,f=>f.k==='cabeel').heal,live:SQA.live&&SQA.live.v};
  // the Balance tab shows the game's number for them
  window.SQDEV=()=>true;SQSUITE.open();await W(800);document.querySelector('#dvs [data-tab="balance"]').click();await W(150);const b=[...document.querySelectorAll('#dvs [data-bv]')].find(x=>x.dataset.bv==='act');if(b)b.click();await W(200);
  o.undefShown=(document.querySelector('#dvs .dv-main')||{}).innerText.includes('game: undefined');
  document.querySelector('#dvs [data-tab="recipes"]').click();await W(250);o.recipesTab=(document.querySelector('#dvs .dv-main')||{}).innerText.includes('Turtle helm');SQSUITE.close();return o});
 t.eq(r.live,7,'library cached on the device');
 t(r.thelm&&r.metbar&&r.bowSM&&r.rhelm&&r.cauldron&&r.cabeel,'later recipes listed '+JSON.stringify(r));
 t.eq(r.frec,[],'no Fletching rows for recipes that moved to the anvil / crafting');t.eq(r.undef,[],'no "undefined" recipe keys');t(r.helm2,'forged armour keyed by its item');
 t(r.foodCabeel,'later foods listed');t.eq(r.oa,[364,90,60],'game numbers taken for later recipes');
 t.eq(r.xp,[7,9,11,5],'published XP applied at start-up to later recipes');t.eq(r.lv,[70,3],'published recipe rows applied to later recipes');t.eq(r.heal,4,'published food row applied to a later food');
 t(!r.undefShown,'Balance shows no "game: undefined"');t(r.recipesTab,'Recipes tab lists Turtle helm')}};
