// Dec 1: a short game message floats by you in up to two lines: over your head, or under your feet while XP numbers rise. Under the
// feet the two lines were drawn in the wrong order, so "+4 yew logs (felled: 1 of 1-3: +2 from Bigger Haul)" read upside down.
module.exports={name:'two-line floating messages read top to bottom, over your head and under your feet',async run(p,t){
 const r=await p.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));await W(400);
  for(let k=0;k<30;k++){try{if(pnOpen)closePanel()}catch(e){/*quiet*/}if(!pnOpen&&!menuOpen)break;await W(100)}
  const C=CanvasRenderingContext2D.prototype,_f=C.fillText;let seen=[];C.fillText=function(tx,x,y){if(/^\+4 yew logs|^\+2 from Bigger/.test(tx))seen.push([tx,y]);return _f.apply(this,arguments)};
  const look=async hi=>{seen=[];SQQL.length=0;drops.length=0;msgT=0;if(hi)drops.push({x:P.x,y:P.y-16,t:0,tx:'+400 WC',c:'#fff'});
   say('+4 yew logs (felled: 1 of 1-3: +2 from Bigger Haul)');await W(120);const a=seen.find(q=>/^\+4/.test(q[0])),b=seen.find(q=>/^\+2 from/.test(q[0]));return a&&b?[a[1]<b[1],a[1]>P.y]:null};
  const o={};try{o.over=await look(false);o.under=await look(true)}finally{C.fillText=_f}return o});
 t(r.over,'the message floats over your head in two lines');t(r.over&&r.over[0],'first line on top');t(r.over&&!r.over[1],'over your head');
 t(r.under,'and under your feet while XP numbers rise');t(r.under&&r.under[0],'first line on top there too');t(r.under&&r.under[1],'under your feet')}};
