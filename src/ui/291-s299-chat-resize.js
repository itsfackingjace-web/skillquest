// ---- 299. Resize the chat window on a computer (Nov 28, Jace: "PC Players should be able to drag the corners of the chat window to resize it") ----
// The chat window (061's #mpchat) gets a handle in each corner on a computer (not while 121 has it at the bottom on a phone or
// tablet, `.sqbot`). Drag one to resize: the corner you hold follows the mouse and the opposite corner stays put, so a top or left
// corner also moves the window. Double-click a corner to put it back as it was. The size and place are remembered on this device
// (localStorage `sq_chatsz` {l, t, w, h}: left, top, width, message list height) and kept inside the screen when the window changes.
// The numbers go into CSS variables on #mpchat with the class `chsz`; the rules are !important because 121 sets the list's height
// itself (to '' on a computer) whenever the window's style changes. window.SQCHATSZ = {get, set, reset}.
(()=>{const pc=document.getElementById('mpchat'),lst=document.getElementById('mpl');if(!pc||!lst)return;
 const KEY='sq_chatsz',MINW=300,MINH=70;
 const css=document.createElement('style');css.textContent=
  '#mpchat.chsz{left:var(--chl)!important;top:var(--cht)!important;right:auto!important;margin:0!important;width:var(--chw)!important;max-width:none!important}'+
  '#mpchat.chsz #mpl{height:var(--chh)!important;box-sizing:border-box}'+
  '#mpchat .chrz{position:absolute;width:16px;height:16px;z-index:2;touch-action:none;display:none;background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;margin:0!important}'+
  '#mpchat:not(.sqbot) .chrz{display:block}'+
  '#mpchat .chrz.tl{left:-5px;top:-5px;cursor:nwse-resize}#mpchat .chrz.br{right:-5px;bottom:-5px;cursor:nwse-resize}'+
  '#mpchat .chrz.tr{right:-5px;top:-5px;cursor:nesw-resize}#mpchat .chrz.bl{left:-5px;bottom:-5px;cursor:nesw-resize}'+
  // a grip in the bottom-right corner, like a desktop window's: six pixel dots
  '#mpchat .chrz.br::after{content:"";position:absolute;right:6px;bottom:6px;width:10px;height:10px;opacity:.7;background:url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'10\' height=\'10\' fill=\'#69411B\'><rect x=\'8\' y=\'2\' width=\'2\' height=\'2\'/><rect x=\'5\' y=\'5\' width=\'2\' height=\'2\'/><rect x=\'8\' y=\'5\' width=\'2\' height=\'2\'/><rect x=\'2\' y=\'8\' width=\'2\' height=\'2\'/><rect x=\'5\' y=\'8\' width=\'2\' height=\'2\'/><rect x=\'8\' y=\'8\' width=\'2\' height=\'2\'/></svg>')+'") no-repeat}';
 document.head.appendChild(css);
 for(const c of['tl','tr','bl','br']){const h=document.createElement('div');h.className='chrz '+c;h.dataset.c=c;h.title='Drag to resize the chat (double-click to reset)';pc.appendChild(h)}
 let S=null;try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(v&&[v.l,v.t,v.w,v.h].every(n=>typeof n==='number'&&isFinite(n)))S=v}catch(e){/*quiet*/}
 const save=()=>{try{if(S)localStorage.setItem(KEY,JSON.stringify(S));else localStorage.removeItem(KEY)}catch(e){/*quiet*/}};
 // the rest of the window around the message list (header, input, padding), so a size can be kept on screen
 const extra=()=>{const r=pc.getBoundingClientRect();return Math.max(0,r.height-lst.getBoundingClientRect().height)};
 function clamp(s){const W2=innerWidth,H2=innerHeight,ex=extra();s.w=Math.max(MINW,Math.min(W2-16,s.w));s.l=Math.max(8,Math.min(W2-8-s.w,s.l));
  s.h=Math.max(MINH,Math.min(H2-16-ex,s.h));s.t=Math.max(8,Math.min(H2-8-ex-s.h,s.t));return s}
 // only writes what changed: the MutationObserver below calls this on every style change of the window
 const put=(k,v)=>{if(pc.style.getPropertyValue(k)!==v)pc.style.setProperty(k,v)};
 function apply(){const mob=pc.classList.contains('sqbot');if(!S||mob){if(pc.classList.contains('chsz'))pc.classList.remove('chsz');return}clamp(S);
  put('--chl',Math.round(S.l)+'px');put('--cht',Math.round(S.t)+'px');put('--chw',Math.round(S.w)+'px');put('--chh',Math.round(S.h)+'px');if(!pc.classList.contains('chsz'))pc.classList.add('chsz')}
 function reset(){S=null;save();if(pc.classList.contains('chsz'))pc.classList.remove('chsz')}
 let D=null;
 pc.addEventListener('pointerdown',e=>{const h=e.target.closest&&e.target.closest('.chrz');if(!h||pc.classList.contains('sqbot'))return;e.preventDefault();e.stopPropagation();
  const r=pc.getBoundingClientRect(),lh=lst.getBoundingClientRect().height;D={c:h.dataset.c,x:e.clientX,y:e.clientY,l:r.left,t:r.top,w:r.width,h:lh,id:e.pointerId,el:h};
  try{h.setPointerCapture(e.pointerId)}catch(err){/*quiet*/}});
 addEventListener('pointermove',e=>{if(!D||e.pointerId!==D.id)return;e.preventDefault();const dx=e.clientX-D.x,dy=e.clientY-D.y,c=D.c,s={l:D.l,t:D.t,w:D.w,h:D.h};
  if(c[1]==='r')s.w=D.w+dx;else{s.w=D.w-dx;s.l=D.l+dx}
  if(c[0]==='b')s.h=D.h+dy;else{s.h=D.h-dy;s.t=D.t+dy}
  // the corner opposite the one you hold stays where it was
  if(s.w<MINW){if(c[1]==='l')s.l=D.l+D.w-MINW;s.w=MINW}if(s.h<MINH){if(c[0]==='t')s.t=D.t+D.h-MINH;s.h=MINH}
  S=s;apply()},{passive:false});
 const end=e=>{if(!D||(e&&e.pointerId!==D.id))return;try{D.el.releasePointerCapture(D.id)}catch(err){/*quiet*/}D=null;save()};
 addEventListener('pointerup',end);addEventListener('pointercancel',end);
 pc.addEventListener('dblclick',e=>{if(e.target.closest&&e.target.closest('.chrz')){e.preventDefault();reset()}});
 // keep it on screen, and follow 121's phone / computer switch (it sets .sqbot whenever the window is shown or the screen changes)
 addEventListener('resize',()=>{if(S&&!pc.classList.contains('sqbot')){apply();save()}});
 new MutationObserver(()=>{if(pc.style.display!=='none')apply()}).observe(pc,{attributes:true,attributeFilter:['class','style']});
 apply();
 window.SQCHATSZ={get:()=>S&&Object.assign({},S),set:v=>{S=v?Object.assign({},v):null;apply();save()},reset};
})();
