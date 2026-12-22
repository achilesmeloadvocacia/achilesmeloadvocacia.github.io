"""Homologação local, sem tráfego externo ou envio de mensagens.
Executar: python -m pip install playwright==1.52.0
python -m playwright install chromium
python tools/homologacao.py
"""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from urllib.parse import urlparse
import json
import shutil
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "relatorio-homologacao"
OUT.mkdir(exist_ok=True)
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT)))
Thread(target=server.serve_forever, daemon=True).start()
origin = f"http://127.0.0.1:{server.server_port}"
urls = [urlparse(x.text).path for x in ET.parse(ROOT / "sitemap.xml").getroot().findall("{*}url/{*}loc")]
results = []
failures = []
try:
    with sync_playwright() as p:
        system_chrome = shutil.which("google-chrome") or shutil.which("chromium")
        browser = p.chromium.launch(executable_path=system_chrome) if system_chrome else p.chromium.launch()
        for width, height in [(320,568),(360,780),(390,844),(768,1024),(1440,900)]:
            context = browser.new_context(viewport={"width":width,"height":height}, reduced_motion="reduce")
            page = context.new_page()
            outside, broken, errors = [], [], []
            def route_request(route):
                if route.request.url.startswith(origin + "/"):
                    route.continue_()
                else:
                    outside.append(route.request.url)
                    route.abort()
            page.route("**/*", route_request)
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("response", lambda r: broken.append(f"{r.status} {r.url}") if r.status >= 400 else None)
            for path in urls:
                outside.clear(); broken.clear(); errors.clear()
                row = {"path":path,"width":width,"height":height,"issues":[]}
                try:
                    response = page.goto(origin+path, wait_until="networkidle", timeout=30000)
                    if not response or response.status != 200:
                        row["issues"].append("HTTP não 200")
                    if page.locator("h1").count()!=1 or not page.locator("h1").first.is_visible():
                        row["issues"].append("H1 ausente, duplicado ou invisível")
                    dims=page.evaluate("""() => ({viewport:document.documentElement.clientWidth, scroll:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth), broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)})""")
                    if dims["scroll"] > dims["viewport"]+2:
                        row["issues"].append(f"Overflow horizontal: {dims}")
                    if dims["broken"]:
                        row["issues"].append(f"Imagens quebradas: {dims['broken']}")
                    # Consent must be visible until refused and never load external resources.
                    panel=page.locator('.am-analytics-panel')
                    if panel.is_visible():
                        if width<=520 and (path=="/" or page.locator('.landing-intro').count()):
                            head_contact=page.locator('a[data-cta-position="header"][href^="https://wa.me/"]').first
                            if not head_contact.is_visible(): row["issues"].append("Contato no cabeçalho oculto no primeiro acesso")
                            elif not head_contact.evaluate("""a=>{const r=a.getBoundingClientRect(), el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.top>=0&&r.bottom<=innerHeight&&(a===el||a.contains(el))}"""):
                                row["issues"].append("Contato do cabeçalho coberto pelo consentimento")
                        sticky=page.locator('.sticky-cta')
                        if sticky.count() and sticky.is_visible():
                            row["issues"].append("Barra de contato visível sobre consentimento")
                        if path in ["/","/suspensao-cnh/","/whatsapp/"] and width in [320,390,1440]:
                            page.screenshot(path=str(OUT/f"{path.strip('/').replace('/','-') or 'home'}-{width}-consent.png"))
                        page.get_by_role('button',name='Recusar',exact=True).click()
                        page.evaluate('window.scrollTo({top:0,behavior:"instant"})')
                        page.wait_for_timeout(100)
                    if path=="/":
                        if not page.locator(".hero-image").is_visible():
                            row["issues"].append("Fotografia profissional oculta")
                        if width <= 980:
                            page.locator("#menuBtn").click()
                            if not page.locator("#closeMenu").is_visible():
                                row["issues"].append("Menu não abriu")
                            page.locator("#closeMenu").click()
                            if page.locator("#menuBtn").get_attribute("aria-expanded")!="false":
                                row["issues"].append("Menu não fechou por botão")
                            page.locator("#menuBtn").click()
                            page.keyboard.press("Escape")
                            if page.locator("#menuBtn").get_attribute("aria-expanded")!="false":
                                row["issues"].append("Menu não fechou por Escape")
                    if path in ["/","/suspensao-cnh/","/whatsapp/"] and width in [390,1440]:
                        page.screenshot(path=str(OUT/f"{path.strip('/').replace('/','-') or 'home'}-{width}.png"),full_page=True)
                        page.screenshot(path=str(OUT/f"{path.strip('/').replace('/','-') or 'home'}-{width}-top.png"))
                    # No opt-in means no event, and no network contact.
                    if page.locator('a[href^="https://wa.me/"]').count():
                        ok=page.evaluate("""() => {let a=document.querySelector('a[href^="https://wa.me/"]');a.addEventListener('click',e=>e.preventDefault(),{once:true});a.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));return (window.dataLayer||[]).length===0}""")
                        if not ok: row["issues"].append("Medição registrada sem consentimento")
                    if page.locator('.landing-intro').count():
                        hero=page.locator('.landing-intro a[data-cta-position="hero"][href^="https://wa.me/"]')
                        if hero.count()!=1 or not hero.is_visible(): row["issues"].append("CTA inicial ausente")
                        elif width > 320:
                            rect=hero.bounding_box()
                            if not rect or rect['y']+rect['height']>height: row["issues"].append("CTA inicial fora da primeira tela")
                        if width<=520:
                            page.evaluate('window.scrollTo({top:document.querySelector(".legal-content").offsetTop+100,behavior:"instant"})')
                            page.wait_for_timeout(120)
                            if not page.locator('.landing-sticky').is_visible(): row["issues"].append("Barra de contato não aparece após rolagem")
                            page.evaluate('window.scrollTo({top:0,behavior:"instant"})')
                        if path=="/whatsapp/" and not page.locator('.landing-intro a[href^="tel:"]').is_visible(): row["issues"].append("Alternativa de telefone ausente")
                    # Recheck width after all load and consent UI work.
                    if page.evaluate('document.documentElement.scrollWidth-innerWidth')>2: row["issues"].append("Overflow horizontal após consentimento")
                    # Reset only the local decision so the next page tests first-visit behavior.
                    page.evaluate('localStorage.removeItem("am_analytics_consent_v1")')
                except Exception as e:
                    row["issues"].append(str(e))
                if outside: row["issues"].append("Requisição externa bloqueada: "+str(outside))
                if broken: row["issues"].append("Recursos HTTP com erro: "+str(broken))
                if errors: row["issues"].append("Erros JavaScript: "+str(errors))
                results.append(row)
                if row["issues"]: failures.append(row)
            context.close()
        browser.close()
finally:
    server.shutdown()
    (OUT/"resultado.json").write_text(json.dumps({"testes":len(results),"falhas":failures,"resultados":results},ensure_ascii=False,indent=2),encoding="utf-8")
    print(f"{len(results)} verificações página/resolução; {len(failures)} com falhas.")
if failures:
    raise SystemExit(1)
