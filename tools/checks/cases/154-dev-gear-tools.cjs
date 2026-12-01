// Nov 29 (Jace: "axes and pickaxes are equippables and therefore should go into the gear tab, and I should be able to tweak their chop dmg
// stats in the gear tab as well"): Dev Suite > Gear lists axes and pickaxes (icon + how it works), with chopping / mining power and the
// requirement. A published rule changes the game: an axe's power is its tier's SQCHOP.POW (chops, wiki, Woodcutting table), a pickaxe's is
// what a swing takes off a rock, and the requirement is checked when you equip it. Upgraded/used copies aren't listed as items of their own.
module.exports={name:'Dev Suite Gear tab edits axes and pickaxes',async run(p,t){
 const r=await p.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));window.SQDEV=()=>true;SQSUITE.open();await W(900);const S=SQSUITE.state,o={};
  document.querySelector('#dvs [data-tab="worn"]').click();await W(200);
  const keys=[...document.querySelectorAll('#dvs .dv-ls .dv-it')].map(b=>b.dataset.k);o.tools=['eq_axe9','eq_pick3'].every(k=>keys.includes(k));o.copies=keys.filter(k=>/^u[123]_|^w\d/.test(k)).length;
  o.sprCopies=SQA.itemKeys().filter(k=>/^u[123]_|^w\d/.test(k)).length;
  document.querySelector('#dvs .dv-it[data-k="eq_axe9"]').click();await W(500);
  o.modes=[...document.querySelectorAll('#dvs [data-a="gm"]')].map(b=>b.dataset.m);o.gm=S.gm;
  [...document.querySelectorAll('#dvs [data-a="gm"]')].find(b=>b.dataset.m==='rules').click();await W(300);
  const pow=()=>document.querySelector('#dvs [data-g="pow"]');o.pow0=pow()&&pow().value;o.fx=!!document.querySelector('#dvs [data-g^="fx_"]');
  const set=async(f,v)=>{const i=document.querySelector('#dvs [data-g="'+f+'"]');i.value=v;i.dispatchEvent(new Event('change',{bubbles:true}));await W(300)};
  await set('pow','6');await set('rql','12');o.axeRule=JSON.stringify(S.draft.gear.eq_axe9);
  document.querySelector('#dvs .dv-it[data-k="eq_pick3"]').click();await W(400);await set('pow','10');o.pickRule=JSON.stringify(S.draft.gear.eq_pick3);
  // in the game (shown as the draft)
  SQA.preview(S.draft);await W(100);o.pow9=SQCHOP.POW[9];o.req9=JSON.stringify(EQ.eq_axe9.req);
  for(let i=0;i<XPS.length;i++)XPS[i]=XT[20];inv.eq_pick3=1;equipItem('eq_pick3');o.mine=SQMINEP();
  inv.eq_axe9=1;equipItem('eq_axe9');o.axeOn=occ('axe');
  SQA.preview(null);await W(100);o.back=[SQCHOP.POW[9],JSON.stringify(EQ.eq_axe9.req),SQMINEP()];SQSUITE.close();return o});
 t(r.tools,'axes and pickaxes are in the Gear list');t.eq(r.copies,0,'no upgraded or used copies in the Gear list');t.eq(r.sprCopies,0,'nor among the sprites');
 t.eq(r.modes,['icon','rules'],'tools have an icon and how they work');t.eq(r.gm,'icon','opens on the icon');t.eq(r.pow0,'3','meteorite axe power 3');t(!r.fx,'no effects for tools');
 t.eq(JSON.parse(r.axeRule||'null'),{pow:6,rq:{s:1,l:12}},'axe rule in the draft');t.eq(JSON.parse(r.pickRule||'null'),{pow:10},'pickaxe rule in the draft');
 t.eq(r.pow9,6,'meteorite tier chops with power 6');t.eq(r.req9,'{"s":1,"l":12}','its requirement is Woodcutting 12');t.eq(r.mine,10,'the iron pickaxe mines for 10');
 t.eq(r.axeOn,'eq_axe9','a Woodcutting 20 player can equip the meteorite axe now');t.eq(r.back,[3,'{"s":1,"l":75}',1.5],'the game\'s own numbers come back (Dec 1: an iron pickaxe\'s mining power is 1.5, like an iron axe)')}};
