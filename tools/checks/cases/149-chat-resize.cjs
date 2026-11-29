// Nov 28 (Jace: "PC Players should be able to drag the corners of the chat window to resize it"): 299's corner handles.
const SHOT=process.env.SQ_SHOTS||'';
module.exports={name:'on a computer the chat window can be resized from its corners',async run(p,t){
 await p.setViewportSize({width:1280,height:800});
 await p.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));await W(600);try{if(pnOpen)closePanel()}catch(e){/*quiet*/}isPC=true;try{localStorage.removeItem('sq_chatsz')}catch(e){/*quiet*/}
  document.getElementById('mpb').click();await W(400)});
 const box=async()=>p.evaluate(()=>{const r=document.getElementById('mpchat').getBoundingClientRect(),l=document.getElementById('mpl').getBoundingClientRect();return{l:Math.round(r.left),t:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),lh:Math.round(l.height),open:document.getElementById('mpchat').style.display!=='none'}});
 const b0=await box();if(SHOT)await p.screenshot({path:SHOT+'before.png'});
 const hs=await p.evaluate(()=>[...document.querySelectorAll('#mpchat .chrz')].map(h=>{const r=h.getBoundingClientRect();return[h.dataset.c,Math.round(r.left+r.width/2),Math.round(r.top+r.height/2),getComputedStyle(h).display,getComputedStyle(h).cursor]}));
 const H=c=>hs.find(h=>h[0]===c);
 // the bottom-right corner: 200 px wider, 150 px taller
 const br=H('br');await p.mouse.move(br[1],br[2]);await p.mouse.down();await p.mouse.move(br[1]+100,br[2]+80,{steps:4});await p.mouse.move(br[1]+200,br[2]+150,{steps:4});await p.mouse.up();await p.waitForTimeout(200);
 const b1=await box();if(SHOT)await p.screenshot({path:SHOT+'after.png'});
 // the top-left corner moves the window: 100 px left and 40 px down, the bottom-right corner stays put
 const tl=await p.evaluate(()=>{const h=document.querySelector('#mpchat .chrz.tl').getBoundingClientRect();return[h.left+h.width/2,h.top+h.height/2]});
 await p.mouse.move(tl[0],tl[1]);await p.mouse.down();await p.mouse.move(tl[0]-100,tl[1]+40,{steps:5});await p.mouse.up();await p.waitForTimeout(200);const b2=await box();
 // remembered after a reload of the page's settings; a double-click puts it back
 const saved=await p.evaluate(()=>{try{return JSON.parse(localStorage.getItem('sq_chatsz'))}catch(e){return null}});
 const tl2=await p.evaluate(()=>{const h=document.querySelector('#mpchat .chrz.tl').getBoundingClientRect();return[h.left+h.width/2,h.top+h.height/2]});await p.mouse.dblclick(tl2[0],tl2[1]);await p.waitForTimeout(200);const b3=await box();
 // on a phone (121's .sqbot) there are no handles and no saved size
 const mob=await p.evaluate(async()=>{SQCHATSZ.set({l:100,t:100,w:700,h:300});isPC=false;try{SQCHATPOS()}catch(e){/*quiet*/}await new Promise(r=>setTimeout(r,100));const pc=document.getElementById('mpchat');const out=[pc.classList.contains('sqbot'),pc.classList.contains('chsz'),getComputedStyle(pc.querySelector('.chrz')).display];isPC=true;try{SQCHATPOS()}catch(e){/*quiet*/}SQCHATSZ.reset();return out});
 t.eq([b0.open,H('br')&&H('br')[3],H('br')&&H('br')[4],H('tr')&&H('tr')[4]],[true,'block','nwse-resize','nesw-resize'],'the chat is open with corner handles [open, shown, bottom-right cursor, top-right cursor]');
 t.eq([b1.w-b0.w,b1.lh-b0.lh,b1.l===b0.l||Math.abs(b1.l-b0.l)<2,b1.t===b0.t],[200,150,true,true],'dragging the bottom-right corner [200 px wider, 150 px taller list, left and top stay]');
 t.eq([b1.l-b2.l,b2.t-b1.t,(b2.l+b2.w)-(b1.l+b1.w),(b2.t+b2.h)-(b1.t+b1.h)],[100,40,0,0],'dragging the top-left corner moves that corner [left, down, right edge stays, bottom edge stays]');
 t(saved&&saved.w===b2.w,'the size is remembered on this device: '+JSON.stringify(saved));
 t.eq([b3.w,b3.lh],[b0.w,b0.lh],'a double-click on a corner puts it back');
 t.eq(mob,[true,false,'none'],'on a phone or tablet [at the bottom, no saved size, no handles]')}};
