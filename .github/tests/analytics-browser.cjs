const { chromium } = require('playwright');
const { statSync, mkdirSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ROOT = 'https://achilesmeloadvocacia.github.io';
const REPO = path.resolve(__dirname, '../..');
const OUT = path.join(REPO, 'qa-analytics');
const ID = 'G-E02CNZW8HX';
(async () => {
  mkdirSync(OUT,{recursive:true});
  const browser = await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined});
  try {
    for(const [name,w,h] of [['desktop',1440,900],['mobile',390,844],['mobile-small',320,568]]) {
      const context=await browser.newContext({viewport:{width:w,height:h}});
      let googleRequests=0; const unexpected=[];
      await context.route('**/*', async route => {
        const u=new URL(route.request().url());
        if(u.origin===ROOT) {
          const local=path.resolve(REPO,'.'+(u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname));
          try {if(!local.startsWith(REPO+path.sep)||!statSync(local).isFile()) throw Error('not a file'); await route.fulfill({path:local});}
          catch {await route.fulfill({status:404,body:''});}
        } else if(u.hostname==='www.googletagmanager.com'&&u.pathname==='/gtag/js'&&u.searchParams.get('id')===ID) {
          googleRequests++; await route.fulfill({contentType:'application/javascript',body:'window.__gaTestLoaded=true;'});
        } else {unexpected.push(u.origin); await route.abort();}
      });
      const page=await context.newPage();
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      const commands=()=>page.evaluate(()=>Array.from(window.dataLayer||[],x=>Array.from(x)));
      const panel=page.getByRole('region',{name:'Cookies de medição opcionais'});
      const refuse=page.getByRole('button',{name:'Recusar',exact:true});
      const accept=page.getByRole('button',{name:'Aceitar medição',exact:true});
      const prefs=page.getByRole('button',{name:'Preferências de cookies',exact:true});
      const clickLink=async sel=>{
        const link=page.locator(sel).first();
        await link.evaluate(el=>el.addEventListener('click',e=>e.preventDefault(),{once:true}));
        await link.dispatchEvent('click');
      };
      await page.goto(ROOT+'/?do_not_send=private#fragment');
      await panel.waitFor({state:'visible'});
      assert.equal(googleRequests,0);
      assert.equal(await page.locator('script[src*="googletagmanager"]').count(),0);
      const hero=page.locator('[data-cta-position="hero"][href^="https://wa.me/"]').first();
      await hero.scrollIntoViewIfNeeded();
      assert(await hero.evaluate(a=>{const r=a.getBoundingClientRect(), el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return a===el||a.contains(el)}),"hero CTA not covered");
      await panel.scrollIntoViewIfNeeded();
      const rect=await panel.boundingBox();
      for(const button of [refuse,accept]){
        const b=await button.boundingBox();
        assert(b.x>=rect.x&&b.y>=rect.y&&b.x+b.width<=rect.x+rect.width+1&&b.y+b.height<=rect.y+rect.height+1);
        assert(b.height>=44);
      }
      assert(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=w+1&&rect.y+rect.height<=h+1);
      const sticky=page.locator('.sticky-cta');
      if(await sticky.count()&&await sticky.isVisible()){
        const s=await sticky.boundingBox();
        assert(rect.y+rect.height<=s.y || rect.y>=s.y+s.height || rect.x+rect.width<=s.x || rect.x>=s.x+s.width,'consent/CTA overlap');
      }
      await page.screenshot({path:path.join(OUT,name+'-home-consent.png')});
      await clickLink('a[href^="https://wa.me/"]');
      assert.equal((await commands()).length,0);
      await refuse.click();
      await page.reload(); assert.equal(googleRequests,0); assert(!await panel.isVisible());
      await prefs.click();await accept.click();
      await page.waitForFunction(()=>window.__gaTestLoaded===true);
      assert.equal(googleRequests,1);
      let c=await commands();
      assert.equal(c.filter(x=>x[0]==='event'&&x[1]==='page_view').length,1);
      assert.equal(c.find(x=>x[0]==='set')[1].page_location,ROOT+'/');
      assert(!JSON.stringify(c).includes('do_not_send'));
      await clickLink('a[href^="https://wa.me/"]');
      await clickLink('a[href^="tel:"]');
      c=await commands();
      assert.equal(c.filter(x=>x[0]==='event'&&x[1]==='whatsapp_click').length,1);
      assert.equal(c.filter(x=>x[0]==='event'&&x[1]==='contact_click').length,1);
      assert(!JSON.stringify(c).includes('wa.me'));
      const whatsapp=c.find(x=>x[0]==='event'&&x[1]==='whatsapp_click')[2];
      assert.equal(whatsapp.cta_position,'header'); assert.equal(whatsapp.contact_channel,'whatsapp');
      assert.equal(c.find(x=>x[0]==='event'&&x[1]==='contact_click')[2].contact_channel,'phone');
      await context.addCookies([{name:'_ga',value:'example',domain:'achilesmeloadvocacia.github.io',path:'/',secure:true}]);
      await prefs.click();
      await Promise.all([page.waitForEvent('framenavigated'),refuse.click()]);
      await page.waitForLoadState('domcontentloaded');
      assert.equal(googleRequests,1);
      assert(!(await context.cookies()).some(x=>x.name==='_ga'));
      assert(!await panel.isVisible());
      await page.goto(ROOT+'/privacidade.html'); assert(await prefs.isVisible()); assert.equal(googleRequests,1);
      await page.goto(ROOT+'/suspensao-cnh/');assert(await prefs.isVisible());
      assert.equal(await page.locator('[data-cta-position="middle"][href^="https://wa.me/"]').count(),1);
      await prefs.click();await panel.waitFor({state:'visible'});await page.screenshot({path:path.join(OUT,name+'-internal-consent.png')});
      assert.deepEqual(errors,[]);
      assert.deepEqual(unexpected,[]);
      console.log('PASS',name,'inline consent fits viewport; buttons visible; CTA preserved; no requests on denial; one script on grant; sanitized events; withdrawal; privacy/internal page.');
      await context.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
