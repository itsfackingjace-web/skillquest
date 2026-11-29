// Nov 28: Dev Suite > Checks didn't look at designed dungeons or new Drop Cards: a dungeon floor could hold a monster that doesn't
// exist, a dungeon could have no entrance (nobody can get in), an entrance could point at a deleted dungeon, and a new card with no
// source never drops. They all published quietly.
module.exports={name:'Dev Suite Checks cover dungeons and new cards',async run(p,t){
 const r=await p.evaluate(()=>{const lib={dungeons:{dg_a:{n:'Crypt',st:'rock',fl:[{w:9,h:9,g:'',m:[{k:'nosuchmob',x:3,y:3},{k:'bat',x:4,y:4}]}]},dg_b:{n:'Linked',st:'rock',fl:[{w:9,h:9,g:'',m:[]}]}},
   islands:{cu_x:{n:'Isle',cv:[{dg:'dg_b'},{dg:'dg_gone'}]}},cards:{cu_moth:{n:'Moth'},cu_ok:{n:'Okay',src:'bat',r:.01}}};
  return SQCHECKS.run(lib).map(o=>o.lvl+' | '+o.where+' | '+o.msg)});
 const has=re=>r.some(l=>re.test(l));
 t(has(/^bad \| Dungeon Crypt \| floor 1 has "nosuchmob"/),'bad monster on a floor '+JSON.stringify(r));t(!has(/"bat", which/),'a real monster is fine');
 t(has(/^warn \| Dungeon Crypt \| has no entrance/),'dungeon without an entrance');t(!has(/Dungeon Linked \| has no entrance/),'dungeon with an entrance is fine');
 t(has(/^bad \| Island Isle \| a dungeon entrance leads to a designed dungeon/),'entrance to a deleted dungeon');
 t(has(/^warn \| Card Moth \| doesn't drop/),'new card without a source');t(!has(/Card Okay/),'new card with a source is fine')}};
