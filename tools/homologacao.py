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
        for width, height in [(360,780),(390,844),(768,1024),(1440,900)]:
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
                    # Simula o evento no DOM, sem navegar para telefone/WhatsApp.
                    if page.locator('a[href^="https://wa.me/"]').count():
                        ok=page.evaluate("""() => {let a=document.querySelector('a[href^="https://wa.me/"]');a.addEventListener('click',e=>e.preventDefault(),{once:true});a.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));return (window.dataLayer||[]).some(x=>x.event==='whatsapp_click')}""")
                        if not ok: row["issues"].append("Evento WhatsApp não encontrado")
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
