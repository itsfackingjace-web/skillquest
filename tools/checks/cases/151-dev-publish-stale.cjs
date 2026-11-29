// Nov 28: the Dev Suite read the live version and the draft once. Publishing from a second device (or a suite left open while another
// device published) wrote the same version number over the newer live version (never saved to the history, and players who already
// had that number never got the new one). Now the publish checks the database first, takes the newer version and draft, and waits
// for another tap. Also: earlier versions are deleted by number, not by downloading the whole history.
module.exports={name:'Dev Suite publish waits when another device published first',players:2,async run([a,b],t){
 const open=p=>p.evaluate(async()=>{window.SQDEV=()=>true;SQSUITE.open();await new Promise(r=>setTimeout(r,900));return SQSUITE.state.ok});
 t.eq(await open(a),'yes','A opens');t.eq(await open(b),'yes','B opens');
 const pub=(p,key,name)=>p.evaluate(async([key,name])=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const S=SQSUITE.state,api=SQSUITE.api;
  S.draft.stats.items=S.draft.stats.items||{};S.draft.stats.items[key]={n:name};await api.dset('draft/stats/items/'+key,{n:name});
  const tab=document.querySelector('#dvs [data-tab="publish"]');if(S.tab==='publish'){document.querySelector('#dvs [data-tab="sprites"]').click();await W(100)}tab.click();await W(300);
  const btn=()=>document.querySelector('#dvs [data-a="pub"]');if(!btn())return{none:1};btn().click();await W(80);btn().click();await W(1200);
  const live=await api.dget('live');return{v:live&&live.v,items:live&&live.stats&&live.stats.items,sv:S.live&&S.live.v,note:document.querySelector('#dvs .dv-note').textContent}},[key,name]);
 const rb=await pub(b,'wood','Timber');t.eq(rb.v,1,'B published v1');
 await a.waitForTimeout(600);
 // A still thinks nothing is live and has an old draft: its first tap must not publish
 const ra=await pub(a,'stone','Rock');
 t.eq(ra.v,1,'A did not overwrite v1');t.eq(ra.items,{wood:{n:'Timber'}},'v1 is still B\'s');t.eq(ra.sv,1,'A now knows v1');t(/another device/.test(ra.note),'A was told: '+ra.note);
 // A's suite took the database's draft (B's Timber plus A's Rock): publishing again works and keeps both
 const ra2=await a.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const api=SQSUITE.api;document.querySelector('#dvs [data-tab="sprites"]').click();await W(100);document.querySelector('#dvs [data-tab="publish"]').click();await W(300);
  const btn=()=>document.querySelector('#dvs [data-a="pub"]');if(!btn())return{none:1};btn().click();await W(80);btn().click();await W(1200);const live=await api.dget('live'),hist=await api.dget('hist');
  return{v:live.v,items:live.stats.items,hist:Object.keys(hist||{}),hist1:hist&&hist[1]&&hist[1].stats.items}});
 t.eq(ra2.v,2,'A published v2');t.eq(ra2.items,{wood:{n:'Timber'},stone:{n:'Rock'}},'v2 has both edits');t.eq(ra2.hist,['1'],'v1 kept in the history');t.eq(ra2.hist1,{wood:{n:'Timber'}},'history holds B\'s v1');
 // the history keeps 20: a few more publishes, then only the newest 20 earlier versions are left
 const rh=await a.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const S=SQSUITE.state,api=SQSUITE.api;
  for(let i=0;i<22;i++){S.draft.stats.items.stone={n:'Rock '+i};await api.dset('draft/stats/items/stone',{n:'Rock '+i});if(!await api.goLive(S.draft,'x','draft'))return{fail:i}}
  const hist=await api.dget('hist');return{v:S.live.v,keys:Object.keys(hist).map(Number).sort((a,b)=>a-b)}});
 t.eq(rh.v,24,'24 versions');t.eq(rh.keys&&rh.keys.length,20,'20 earlier versions kept');t.eq(rh.keys&&rh.keys[0],4,'oldest kept is v4')}};
