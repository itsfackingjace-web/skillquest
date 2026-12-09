// ---- 305a. Export mode: a copy of the game that can't write anything (window.SQEXPORTMODE) ----
// Dec 3 (Jace: "build the read-only export to the import format doc"): Dev Suite > Export reads players' saves and turns each one into
// the record SkillQuest 3D imports (claude/skillquest-3d-import-format.md in the SkillquestMMO project). It loads each save with the
// game's own loader, in a second copy of the game in a hidden frame (index.html?sqexport=1), so every special case of the loaders
// (equipped gear stored as tiers and flags, upgrades, durability...) is the game's own code, and the developer's game is untouched.
// That copy must never write anything anywhere, so it is sealed here, before any other part of the game runs:
//   - it only turns on in a frame of the same site (a link with ?sqexport=1 opened on its own does nothing);
//   - localStorage / sessionStorage are private copies in memory (it can read the device's saves and the cached asset library,
//     and whatever it "saves" is thrown away with the frame);
//   - no IndexedDB, no WebSocket, no beacons, no new windows; fetch and XMLHttpRequest may only GET;
//   - 061 never loads Firebase in it (MP_OK is false), so it is never signed in and can't touch the database;
//   - its sound is off.
(()=>{let on=false;
 /* 9 Dec: SkillQuest 3D's site may open this sealed copy too, to turn a player's own 2D save into the record 3D imports (296's sq3d-convert) */
 const SQ3DO=['https://itsfackingjace-web.github.io'];
 let par='';try{par=window.parent.location.origin}catch(e){try{par=(location.ancestorOrigins&&location.ancestorOrigins[0])||new URL(document.referrer).origin}catch(e2){par=''}}
 try{on=new URLSearchParams(location.search).get('sqexport')==='1'&&window.parent!==window&&(par===location.origin||SQ3DO.includes(par))}catch(e){on=false}
 window.SQEXPORTPARENT=par;
 window.SQEXPORTMODE=on;if(!on)return;
 const mem=real=>{const m=new Map();try{for(let i=0;i<real.length;i++){const k=real.key(i);m.set(k,real.getItem(k))}}catch(e){/*quiet*/}
  return{get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.has(String(k))?m.get(String(k)):null,setItem:(k,v)=>{m.set(String(k),String(v))},
   removeItem:k=>{m.delete(String(k))},clear:()=>m.clear()}};
 for(const n of['localStorage','sessionStorage']){let real=null;try{real=window[n]}catch(e){/*quiet*/}try{Object.defineProperty(window,n,{value:mem(real||{length:0}),configurable:true})}catch(e){/*quiet*/}}
 try{Object.defineProperty(window,'indexedDB',{value:undefined,configurable:true})}catch(e){/*quiet*/}
 const no=()=>{throw new Error('export mode: nothing is written')};
 try{window.WebSocket=function(){no()}}catch(e){/*quiet*/}
 try{navigator.sendBeacon=()=>false}catch(e){/*quiet*/}
 window.open=()=>null;
 const _f=window.fetch;window.fetch=function(u,o){const m=String(o&&o.method||(u&&u.method)||'GET').toUpperCase();if(m!=='GET'&&m!=='HEAD')return Promise.reject(new Error('export mode: read-only'));return _f.apply(this,arguments)};
 const XO=XMLHttpRequest.prototype.open,XS=XMLHttpRequest.prototype.send;
 XMLHttpRequest.prototype.open=function(m){this._sqm=String(m||'GET').toUpperCase();return XO.apply(this,arguments)};
 XMLHttpRequest.prototype.send=function(){if(this._sqm!=='GET'&&this._sqm!=='HEAD')no();return XS.apply(this,arguments)};
 // sound off: every audio context starts suspended and stays that way; media elements don't play
 const AC=window.AudioContext||window.webkitAudioContext;
 if(AC){const Q=function(...a){const c=new AC(...a);try{c.suspend()}catch(e){/*quiet*/}c.resume=()=>Promise.resolve();return c};Q.prototype=AC.prototype;window.AudioContext=Q;window.webkitAudioContext=Q}
 try{HTMLMediaElement.prototype.play=function(){return Promise.resolve()}}catch(e){/*quiet*/}
})();
