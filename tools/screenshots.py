import functools, http.server, re, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

# ---- ここから QC Workbench の撮影で共通（qc-workbench-new-tool の references/images.md） ----
ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT
OUT = ROOT / 'docs' / 'screenshots'
FONT_DIR = Path(sys.argv[1] if len(sys.argv) > 1 else 'fonts')


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(SITE)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{srv.server_port}/index.html'


URL = serve()


def font_css():
    css = ''
    for pkg, files in [('biz-udpgothic', ['400.css', '700.css']), ('ibm-plex-mono', ['500.css'])]:
        base = next(FONT_DIR.glob(f'fontsource-{pkg}-*/package'))
        for f in files:
            css += re.sub(r'url\(\./files/([^)]+)\)', lambda m: f'url(https://fonts.local/{pkg}/{m.group(1)})', (base / f).read_text(encoding='utf-8'))
    return css


def route_fonts(page):
    css = font_css()
    page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=css))
    def serve_font(r):
        pkg, name = r.request.url.split('https://fonts.local/')[1].split('/', 1)
        path = next(FONT_DIR.glob(f'fontsource-{pkg}-*/package/files')) / name
        r.fulfill(status=200, content_type='font/woff2' if name.endswith('woff2') else 'font/woff', body=path.read_bytes())
    page.route('https://fonts.local/**', serve_font)
# ---- ここまで共通 ----


# 字体の読み込みを確かめる文字（日本語版・英語版）
FONT_TEXT = {"": ("範囲を貼り付け", "測定値"), "en-": ("paste a range", "Measured values")}


def open_page(browser, url, pre="", **ctx):
    c = browser.new_context(service_workers="block", **ctx)
    p = c.new_page()
    route_fonts(p)
    p.goto(url)
    p.wait_for_load_state("networkidle")
    ok = p.evaluate("""async ([a, b]) => { await document.fonts.ready;
        await document.fonts.load("15px 'BIZ UDPGothic'", a);
        await document.fonts.load("700 28px 'BIZ UDPGothic'", b);
        return [document.fonts.check("15px 'BIZ UDPGothic'", a),
                document.fonts.check("700 28px 'BIZ UDPGothic'", b),
                document.fonts.check("500 15px 'IBM Plex Mono'", "0.85")]; }""", list(FONT_TEXT[pre]))
    assert all(ok), f"フォント未読込: {ok}"
    return c, p


def settle(p):
    p.wait_for_timeout(400)
    p.evaluate("document.fonts.ready")


def shot(p, selector, name, pad=0):
    p.add_style_tag(content="header.top{position:static!important}")
    el = p.locator(selector).first
    el.scroll_into_view_if_needed()
    settle(p)
    if pad:
        box = el.bounding_box()
        p.screenshot(path=str(OUT / name), full_page=True,
                     clip={"x": max(0, box["x"] - pad), "y": max(0, box["y"] + p.evaluate("scrollY") - pad),
                           "width": box["width"] + pad * 2, "height": box["height"] + pad * 2})
    else:
        el.screenshot(path=str(OUT / name))


def take(b, url, pre):
    """日本語版（pre=""）と英語版（pre="en-"）で同じ画面を撮る。ファイル名の頭に pre を付ける"""
    c, p = open_page(b, url, pre, viewport={"width": 1180, "height": 900}, color_scheme="light")
    p.evaluate("window.scrollTo(0,0)")
    settle(p)
    p.screenshot(path=str(OUT / f"{pre}overview.png"), clip={"x": 0, "y": 0, "width": 1180, "height": 900})
    shot(p, "#secCond", f"{pre}conditions.png", pad=12)
    shot(p, "#secAccIn", f"{pre}input-diff.png", pad=12)
    shot(p, "#secJudge", f"{pre}judge.png", pad=12)
    shot(p, "#accMulti", f"{pre}angles.png", pad=12)
    shot(p, "#secDetail", f"{pre}detail.png", pad=12)
    p.click("#segAccMode button[data-v='all']")
    shot(p, "#accIn", f"{pre}input-abs.png", pad=10)
    p.click("#segAccMode button[data-v='anchor']")
    p.click("#nPlus")
    for col, v in ((9, "-0.6"), (11, "0.2")):
        sel = f"input[data-tab='acc'][data-r='0'][data-col='{col}']"
        p.fill(sel, v)
        p.dispatch_event(sel, "input")
    shot(p, "#secJudge", f"{pre}judge4.png", pad=12)
    c.close()

    c, p = open_page(b, url + "#mid", pre, viewport={"width": 1180, "height": 900}, color_scheme="light")
    p.click("#segGeom button[data-v='single']")
    shot(p, "#secMidIn", f"{pre}mid-input.png", pad=12)
    shot(p, "#secMidRes", f"{pre}mid.png", pad=12)
    c.close()

    c, p = open_page(b, url, pre, viewport={"width": 390, "height": 844}, device_scale_factor=2,
                     is_mobile=True, has_touch=True, color_scheme="dark")
    p.evaluate("""() => { const el = document.getElementById('accBanner');
        const h = document.querySelector('header.top').getBoundingClientRect().height;
        window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - h - 12); }""")
    settle(p)
    p.screenshot(path=str(OUT / f"{pre}mobile.png"))
    c.close()


with sync_playwright() as pw:
    OUT.mkdir(parents=True, exist_ok=True)
    b = pw.chromium.launch()
    take(b, URL, "")
    take(b, URL.replace("index.html", "en/index.html"), "en-")
    b.close()
print("docs/screenshots/*.png（英語版は en-*.png）を書き出した")
