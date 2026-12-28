const fs=require('fs'),path=require('path'),http=require('http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..');const out=path.join(root,'qa-v8');fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.png':'image/png','.woff':'font/woff','.xml':'application/xml'};
const server=http.createServer((req,res)=>{try{let p=path.join(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');if(!p.startsWith(root)||!fs.existsSync(p)){res.writeHead(404);res.end('404');return;}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');res.end(fs.readFileSync(p))}catch(e){res.writeHead(500);res.end(e.message)}});
const paths=[...fs.readFileSync(path.join(root,'sitemap.xml'),'utf8').matchAll(/<loc>https:\/\/achilesmeloadvocacia\.github\.io(.*?)<\/loc>/g)].map(m=>m[1]||'/');
const special=['/','/suspensao-cnh/','/whatsapp/','/golpe-pix/','/recursos-multas/','/veiculo-nao-transferido/','/artigos/','/artigos/notificacao-suspensao/','/transito/','/instagram-bloqueado/'];
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});
const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'reduce'});
let deniedExternal=[],errors=[];
await context.route('**/*',async route=>{let u=route.request().url();if(u.startsWith(base))return route.continue();deniedExternal.push(u);if(u.startsWith('https://www.googletagmanager.com/gtag/js'))return route.fulfill({status:200,contentType:'application/javascript',body:'/* simulated only */'});return route.abort()});
const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
let results=[];
for(const size of [{width:360,height:640},{width:390,height:844},{width:1440,height:900}]){
 await page.setViewportSize(size);
 for(const p of paths){
  await page.goto(base+p,{waitUntil:'load'});await page.evaluate(async()=>{localStorage.removeItem('am_analytics_consent_v1');await document.fonts.ready});await page.reload({waitUntil:'load'});await page.evaluate(()=>document.fonts.ready);
  const before=await page.evaluate(()=>{const rect=a=>{let r=a.getBoundingClientRect(),el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return [Math.round(r.top),Math.round(r.bottom),r.width>0&&r.height>0,!!el&&(a===el||a.contains(el))]};return {overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),header:[...document.querySelectorAll('[data-cta-position="header"]')].map(rect),hero:[...document.querySelectorAll('[data-cta-position="hero"]')].map(rect),h1:document.querySelectorAll('h1').length,privacy:!!document.querySelector('.am-analytics-panel:not([hidden])'),imageErrors:[...document.images].filter(i=>i.complete&&i.naturalWidth===0&&i.getAttribute('loading')!=='lazy').map(i=>i.src),dataLayer:window.dataLayer?.length||0,bodyFont:getComputedStyle(document.body).fontSize,missingAnchors:[...document.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href')).filter(h=>h.length>1&&!document.getElementById(h.slice(1))),title:document.title,faq:document.querySelectorAll('.v8-faq details').length}}); 
  let row={p,size,before,issues:[]};if(before.overflow)row.issues.push('horizontal overflow');if(before.h1!==1)row.issues.push('h1 count');if(!before.privacy)row.issues.push('consent absent');if(before.imageErrors.length)row.issues.push('image error');if(before.dataLayer)row.issues.push('analytics before consent');if(before.missingAnchors.length)row.issues.push('missing anchors');
  if(before.header.length&&!before.header.some(x=>x[2]&&x[0]>=0&&x[1]<=size.height&&x[3]))row.issues.push('header contact not clickable');
  if(before.hero.length&&p.indexOf('/artigos/')!==0&&!before.hero.some(x=>x[2]&&x[0]>=0&&x[1]<=size.height&&x[3]))row.issues.push('hero contact below viewport');
  let name=p==='/'?'home':p.replace(/^\//,'').replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
  if(size.width!==360)await page.screenshot({path:path.join(out,name+'-'+size.width+'-first.png')});
  await page.locator('[data-choice="denied"]').click();await page.waitForTimeout(55);
  if(await page.locator('.am-analytics-panel:not([hidden])').count())row.issues.push('rejection failed');
  if(before.faq){let first=page.locator('.v8-faq details summary').first();await first.click();if(!(await first.evaluate(x=>x.parentElement.open)))row.issues.push('FAQ did not open');await first.click();}
  if(p==='/'&&size.width<761){await page.locator('#menuBtn').click();if(!await page.locator('#mobileMenu').isVisible())row.issues.push('mobile menu did not open');await page.locator('#closeMenu').click();if(await page.locator('#mobileMenu').isVisible())row.issues.push('mobile menu did not close');}
  await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(50);
  if(special.includes(p)&&size.width!==360)await page.screenshot({path:path.join(out,name+'-'+size.width+'-full.png'),fullPage:true});
  const after=await page.evaluate(()=>{let a=document.querySelector('[data-cta-position="hero"]');let r=a?.getBoundingClientRect();return {overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),hero:r?[Math.round(r.top),Math.round(r.bottom)]:null,sticky:!!document.querySelector('.sticky-cta:not([hidden])'),fonts:[...document.fonts].map(f=>[f.family,f.status])}});row.after=after;if(after.overflow)row.issues.push('overflow after consent');
  results.push(row);console.log(size.width,p,row.issues.join(';')||'OK',JSON.stringify(before.hero)); 
 }
}
// Consent behavior: intercepted Google script, no real outgoing request or actual message.
await page.goto(base+'/suspensao-cnh/',{waitUntil:'load'});await page.evaluate(()=>localStorage.removeItem('am_analytics_consent_v1'));await page.reload({waitUntil:'load'});await page.locator('[data-choice="granted"]').click();await page.waitForTimeout(80);
const analytics=await page.evaluate(()=>{let a=document.querySelector('[data-cta-position="hero"]');a.addEventListener('click',e=>e.preventDefault(),{once:true});a.click();return [...(window.dataLayer||[])].map(x=>Array.from(x))});
console.log('analytics simulated',JSON.stringify(analytics.filter(x=>x[0]==='event')));
const report={rows:results,errors,deniedExternal,analyticsEvents:analytics.filter(x=>x[0]==='event'),passed:results.filter(r=>!r.issues.length).length,total:results.length};fs.writeFileSync(path.join(out,'resultado-v8.json'),JSON.stringify(report,null,2));console.log('summary',report.passed,report.total,'errors',errors,'external connections intercepted',deniedExternal);
await browser.close();server.close();if(report.passed!==report.total||errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);server.close();process.exit(1)})
