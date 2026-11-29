// Nov 29 (Jace: page the Admin tab's downloads): a bug report's screenshot goes to bugshots/<id> (the report gets hs:1), Dev Suite > Admin
// lists the newest 50 reports with "Load older" and downloads a screenshot only when you open it, and Economy (every player's save)
// runs only when asked.
module.exports={name:'bug reports keep screenshots apart and Admin pages them',async run(p,t){
 // a report with a screenshot, sent from the game's BUG form
 await p.evaluate(()=>{document.getElementById('mpbug').click()});await p.waitForTimeout(300);
 await p.fill('#bgw','The bridge on Hollow eats my boots');await p.evaluate(()=>{const s=document.getElementById('bgs');if(s&&!s.checked)s.click()});
 await p.evaluate(()=>document.getElementById('bgsend').click());await p.waitForTimeout(800);
 const r=await p.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const T=window.__db.T,bugs=T.bugs||{},ids=Object.keys(bugs);const mine=ids.find(k=>bugs[k].what&&bugs[k].what.includes('bridge'));
  const o={mine:!!mine,inline:mine?!!bugs[mine].shot:null,hs:mine?bugs[mine].hs:null,shot:mine?String((T.bugshots||{})[mine]||'').slice(0,10):''};
  // 60 older reports
  for(let i=0;i<60;i++){const k='a'+String(i).padStart(3,'0');await window.__db.set('bugs/'+k,{u:'zz',what:'old report '+i,t:1000+i,n:'Old'})}
  window.SQDEV=()=>true;SQSUITE.open();await W(900);document.querySelector('#dvs [data-tab="admin"]').click();await W(600);
  const cards=()=>[...document.querySelectorAll('#dvs .dv-main .dv-card')].length;const all=[...document.querySelectorAll('#dvs [data-adm]')].find(b=>b.dataset.adm==='bf:all');all.click();await W(300);
  o.first=cards();o.older=!!document.querySelector('#dvs [data-adm="bolder"]');document.querySelector('#dvs [data-adm="bolder"]').click();await W(800);o.after=cards();o.olderAfter=!!document.querySelector('#dvs [data-adm="bolder"]');
  const sb=document.querySelector('#dvs [data-adm="shot:'+mine+'"]');o.btn=!!sb;if(sb){sb.click();await W(600)}const im=document.querySelector('#dvs img[alt="Screenshot"]');o.img=im?im.src.slice(0,10):'';
  // Economy waits for the button
  document.querySelector('#dvs [data-adm="v:eco"]').click();await W(300);
  o.ecoAsk=!!document.querySelector('#dvs [data-adm="ecogo"]');document.querySelector('#dvs [data-adm="ecogo"]').click();await W(1500);o.ecoDone=/Gold/.test(document.querySelector('#dvs .dv-main').innerText);
  SQSUITE.close();return o});
 t(r.mine,'report sent');t.eq(r.inline,false,'no screenshot inside the report');t.eq(r.hs,1,'the report says it has one');t.eq(r.shot,'data:image','screenshot stored apart');
 t.eq(r.first,50,'50 newest reports first');t(r.older,'a Load older button');t.eq(r.after,61,'then all 61');t(!r.olderAfter,'no more to load');
 t(r.btn,'Show screenshot button');t.eq(r.img,'data:image','the screenshot loads when opened');t(r.ecoAsk,'Economy waits to be asked');t(r.ecoDone,'and counts when asked')}};
