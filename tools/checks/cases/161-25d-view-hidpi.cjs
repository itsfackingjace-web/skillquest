// 294 on a 1.5x screen (Dec 1, Jace's laptop): sprites carry more detail, so the sprite sheet needs 2048. The WebGL texture
// keeps the size it was made with, so a grown sheet needs a new texture; before the fix every sprite showed a magnified wrong corner.
module.exports={name:'2.5D view on a 1.5x screen: small layers, and the sprite texture is as big as the sprite sheet',
 context:{viewport:{width:1000,height:535},deviceScaleFactor:1.5},
 init:()=>{try{localStorage.setItem('sq_25d','1')}catch(e){}},
 async run(p,t){await p.waitForTimeout(3000);
  const s=await p.evaluate(()=>SQ25D.state());
  t(s.loaded&&!s.failed&&s.frames>5,'the 2.5D view did not run: '+JSON.stringify(s));
  t(s.CW>0&&s.CW*s.CH<700*700,'the layers are bigger than what the camera sees ('+s.CW+'x'+s.CH+')');
  t(s.texMade===s.AW&&s.texH===s.AH,'the sprite texture ('+s.texMade+'x'+s.texH+') is not the sprite sheet\'s size ('+s.AW+'x'+s.AH+')');
  t(!s.overflow,'sprites did not fit the sprite sheet ('+s.overflow+')')}};
