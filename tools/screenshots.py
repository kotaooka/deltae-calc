from playwright.sync_api import sync_playwright
from qcw_shot import OUT, open_page, serve

URL = serve()


def open_at(b, path, **ctx):
    ui, head = ("paste a range", "Measured values") if path.startswith("en/") else ("範囲を貼り付け", "測定値")
    p = open_page(b, URL + path, ui, "0.85", **ctx)
    ok = p.evaluate("""async (s) => { await document.fonts.load("700 28px 'BIZ UDPGothic'", s);
        return document.fonts.check("700 28px 'BIZ UDPGothic'", s); }""", head)
    assert ok, f"フォント未読込: {path}"
    return p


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


def take(b, path, pre):
    p = open_at(b, path, viewport={"width": 1180, "height": 900}, color_scheme="light")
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
    p.context.close()

    p = open_at(b, path + "#mid", viewport={"width": 1180, "height": 900}, color_scheme="light")
    p.click("#segGeom button[data-v='single']")
    shot(p, "#secMidIn", f"{pre}mid-input.png", pad=12)
    shot(p, "#secMidRes", f"{pre}mid.png", pad=12)
    p.context.close()

    p = open_at(b, path, viewport={"width": 390, "height": 844}, device_scale_factor=2,
                     is_mobile=True, has_touch=True, color_scheme="dark")
    p.evaluate("""() => { const el = document.getElementById('accBanner');
        const h = document.querySelector('header.top').getBoundingClientRect().height;
        window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - h - 12); }""")
    settle(p)
    p.screenshot(path=str(OUT / f"{pre}mobile.png"))
    p.context.close()


with sync_playwright() as pw:
    OUT.mkdir(parents=True, exist_ok=True)
    b = pw.chromium.launch()
    take(b, "index.html", "")
    take(b, "en/index.html", "en-")
    b.close()
print("docs/screenshots/*.png（英語版は en-*.png）を書き出した")
