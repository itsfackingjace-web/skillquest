// 294 on a 1.5x screen (Dec 1, Jace's laptop): sprites carry more detail, so the sprite sheet needs 2048. The WebGL texture
// keeps the size it was made with, so a grown sheet needs a new texture; before the fix every sprite showed a magnified wrong corner.
module.exports={name:'2.5D view on a 1.5x screen: the sprite texture is as big as the sprite sheet',
 context:{viewport:{width:1000,height:535},deviceScaleFactor:1.5},
 init:()=>{try{localStorage.setItem('sq_25d','1')}catch(e){}},
 async run(p,t){await p.waitForTimeout(3000);
  const s=await p.evaluate(()=>SQ25D.state());
  t(s.loaded&&!s.failed&&s.frames>5,'the 2.5D view did not run: '+JSON.stringify(s));
  t(s.AW>=2048,'the sprite sheet stayed small on a detailed screen ('+s.AW+')');
  t(s.texW===s.AW&&s.texMade===s.AW,'the sprite texture ('+s.texMade+') is not the sprite sheet\'s size ('+s.AW+')');
  t(!s.overflow,'sprites did not fit the sprite sheet ('+s.overflow+')')}};
