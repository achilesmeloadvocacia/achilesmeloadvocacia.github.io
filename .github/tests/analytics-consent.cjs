const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const code = fs.readFileSync(__dirname + '/../../assets/contact-events.js', 'utf8');
const origin = 'https://achilesmeloadvocacia.github.io';
const storage = new Map(), cookies = new Map();
let reloads = 0;
class Element {
  constructor(tag) {this.tagName=tag;this.children=[];this.listeners={};this.attributes={};this.dataset={};this.hidden=false;this.classList={add(){}};}
  append(...els){for(const el of els){el.parent=this;this.children.push(el)}}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
  setAttribute(k,v){this.attributes[k]=v}
  addEventListener(k,fn){(this.listeners[k]??=[]).push(fn)}
  fire(k,event){(this.listeners[k]||[]).forEach(fn=>fn(event))}
  closest(selector){return selector==='a[href]'&&this.tagName==='a'||selector==='button[data-choice]'&&this.tagName==='button'?this:null}
  querySelector(selector){return selector==='button'?new Element('button'):null}
  focus(){}
  getAttribute(k){return this.attributes[k]??null}
}
function loadPage() {
  const head=new Element('head'), body=new Element('body'),footer=new Element('footer'),canonical=new Element('link');
  canonical.href=origin+'/suspensao-cnh/?ignored=1#ignored';
  body.append(footer);
  const listeners={};
  const document={title:'Suspensão de CNH',referrer:'https://www.google.com/search?q=private',head,body,
    createElement:tag=>new Element(tag),querySelector:s=>s==='footer'?footer:s==='link[rel="canonical"]'?canonical:s==='.sticky-cta'?new Element('div'):null,
    addEventListener(k,fn){(listeners[k]??=[]).push(fn)}
  };
  Object.defineProperty(document,'cookie',{get:()=>[...cookies].map(x=>x.join('=')).join('; '),set:s=>{if(s.includes('Max-Age=0'))cookies.delete(s.split('=')[0]);}});
  const events={};
  const window={addEventListener(k,fn){events[k]=fn}};
  const location={origin,hostname:'achilesmeloadvocacia.github.io',href:origin+'/suspensao-cnh/?do_not_send=private#hash',reload(){reloads++}};
  const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
  const context={window,document,location,Element,URL,localStorage,Date};
  vm.runInNewContext(code,context);
  const panel=body.children.find(x=>x.tagName==='section');
  const preference=footer.children.find(x=>x.tagName==='button');
  return {
    window,head,panel,preference,
    choose(choice){const b=new Element('button');b.dataset.choice=choice;panel.fire('click',{target:b});},
    click(href,position){const a=new Element('a');a.setAttribute('href',href);a.dataset.ctaPosition=position;(listeners.click||[]).forEach(f=>f({target:a}));},
    scriptCount:()=>head.children.filter(x=>x.tagName==='script'&&x.src.includes('googletagmanager')).length,
    commands:()=>JSON.parse(JSON.stringify((window.dataLayer||[]).map(a=>Array.from(a)))),
    storageEvent:()=>events.storage({key:'am_analytics_consent_v1'})
  }
}
const key='am_analytics_consent_v1';
let p=loadPage();
assert.equal(p.scriptCount(),0);assert.equal(p.panel.hidden,false);
p.click('https://wa.me/5511913473579?text=segredo');assert.deepEqual(p.commands(),[]);
p.choose('denied');assert.equal(p.scriptCount(),0);assert.equal(p.panel.hidden,true);
p=loadPage();assert.equal(p.panel.hidden,true);assert.equal(p.scriptCount(),0);
p.preference.fire('click',{});assert.equal(p.panel.hidden,false);
p.choose('granted');assert.equal(p.scriptCount(),1);
let c=p.commands();assert.equal(c.filter(a=>a[0]==='config').length,1);
assert.equal(c.filter(a=>a[0]==='event'&&a[1]==='page_view').length,1);
assert.equal(c.find(a=>a[0]==='set')[1].page_location,origin+'/suspensao-cnh/');
assert.equal(c.find(a=>a[0]==='set')[1].page_referrer,'https://www.google.com/');
assert.equal(c.find(a=>a[0]==='consent'&&a[1]==='default')[2].analytics_storage,'denied');
assert.equal(c.find(a=>a[0]==='consent'&&a[1]==='update')[2].analytics_storage,'granted');
assert.equal(c.find(a=>a[0]==='consent'&&a[1]==='update')[2].ad_storage,'denied');
p.click('https://wa.me/5511913473579?text=segredo','hero');p.click('tel:+5511913473579','sticky');p.click('mailto:secret@example.com','untrusted-secret');p.click('/whatsapp/');
c=p.commands();assert.equal(c.filter(a=>a[0]==='event'&&a[1]==='whatsapp_click').length,1);assert.equal(c.filter(a=>a[0]==='event'&&a[1]==='contact_click').length,2);
assert.equal(c.find(x=>x[0]==='event'&&x[1]==='whatsapp_click')[2].cta_position,'hero');assert.equal(c.find(x=>x[0]==='event'&&x[1]==='contact_click')[2].contact_channel,'phone');assert.equal(c.filter(x=>x[0]==='event'&&x[1]==='contact_click')[1][2].cta_position,'other');assert(!JSON.stringify(c).includes('untrusted-secret'));assert(!JSON.stringify(c).includes('segredo'));assert(!JSON.stringify(c).includes('5511913473579'));assert(!JSON.stringify(c).includes('secret@example.com'));assert(!JSON.stringify(c).includes('private'));assert(!JSON.stringify(c).includes('ignored'));
p.choose('granted');assert.equal(p.scriptCount(),1);
let sameSite=loadPage();assert.equal(sameSite.scriptCount(),1);
cookies.set('_ga','dummy');cookies.set('_ga_E02CNZW8HX','dummy');cookies.set('unrelated','keep');
p.choose('denied');assert.equal(p.scriptCount(),0);assert.equal(reloads,1);assert.equal(p.window['ga-disable-G-E02CNZW8HX'],true);
assert(!cookies.has('_ga'));assert(!cookies.has('_ga_E02CNZW8HX'));assert(cookies.has('unrelated'));
sameSite.storageEvent();assert.equal(sameSite.scriptCount(),0);assert.equal(sameSite.window['ga-disable-G-E02CNZW8HX'],true);
p=loadPage();assert.equal(p.scriptCount(),0);assert.equal(p.panel.hidden,true);
storage.set(key,JSON.stringify({choice:'granted',expires:Date.now()-1}));p=loadPage();assert.equal(p.scriptCount(),0);assert.equal(p.panel.hidden,false);
console.log('PASS: default opt-out, persistence, one script, no raw query/referrer/contact details, click events, duplicate prevention, cookie cleanup, revocation across tabs, expiry.');
