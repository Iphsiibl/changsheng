"""Offline Playwright checks for the public site counter. Run after tools/build.mjs."""

import json
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://iphsiibl.github.io"
HOME = ORIGIN + "/changsheng/"
API = "https://cdn.busuanzi.cc/api.php"
HEADERS = {
    "Access-Control-Allow-Origin": ORIGIN,
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
}
PV, UV = 1234567, 54321
SUCCESS = {
    "busuanzi_page_pv": PV,
    "busuanzi_page_uv": UV,
    "busuanzi_site_pv": 99999999,
    "busuanzi_site_uv": 88888888,
}


def test_page(browser, url, scenario):
    """Serve the actual built files under the production origin entirely in memory."""
    context = browser.new_context(service_workers="block")
    context.add_cookies([{"name": "example", "value": "do-not-send", "url": API}])
    requests, errors = [], []

    def intercept(route):
        req = route.request
        if req.url.startswith(HOME):
            path = ROOT / unquote(urlsplit(req.url).path[len("/changsheng/"):])
            if path.is_dir():
                path /= "index.html"
            if not path.resolve().is_relative_to(ROOT) or not path.is_file():
                errors.append("Missing local asset: " + req.url)
                return route.fulfill(status=404)
            return route.fulfill(path=path)
        if req.url != API:
            errors.append("Unexpected network request: " + req.url)
            return route.abort()
        if req.method == "OPTIONS":
            return route.fulfill(status=204, headers=HEADERS)
        requests.append(req)
        if scenario == "offline":
            return route.abort("internetdisconnected")
        payload = {"busuanzi_page_pv": "oops", "busuanzi_page_uv": -1} if scenario == "invalid" else SUCCESS
        return route.fulfill(status=200, headers=HEADERS, json=payload)

    # Never call route.continue_ or route.fetch. Block all external connections, including
    # unexpected tracking requests, even if this test is run on a production machine.
    context.route(re.compile(r"^https?://"), intercept)
    context.add_init_script("""
        window.counterOptions = []
        const original = window.fetch
        window.fetch = (url, init) => {
          const req = new Request(url, init)
          if (req.url.startsWith('https://cdn.busuanzi.cc/')) {
            window.counterOptions.push([req.credentials, req.referrerPolicy])
          }
          return original.call(window, url, init)
        }
    """)
    try:
        page = context.new_page()
        page.set_default_timeout(6500)
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.goto(url, wait_until="networkidle")
        if scenario == "local":
            assert page.locator("#headline").is_visible(), "Local page did not load"
            assert not requests and not page.evaluate("counterOptions"), "Local preview counted"
        else:
            toggle = page.locator("#statToggle")
            panel = page.locator("#statPanel")
            expect(toggle).to_be_visible()
            expect(panel).to_be_hidden()
            if scenario == "ok":
                expect(page.locator("#statViews")).to_have_text(re.compile(r"\d"))
            else:
                expect(toggle).to_contain_text("访问统计")
            toggle.click()
            expect(panel).to_be_visible()
            if scenario == "ok":
                def numeric(el):
                    return re.sub(r"[,，\s]", "", el.inner_text())
                assert str(PV) in numeric(panel), panel.inner_text()
                assert str(UV) in numeric(page.locator("#statVisitors")), panel.inner_text()
                assert "99999999" not in numeric(panel), "Used domain-wide counter"
            else:
                expect(panel).to_contain_text("暂时无法获取")
            toggle.click()
            expect(panel).to_be_hidden()
            if url == HOME:
                page.locator("#search").fill("NMN")
                page.locator("#results .pin").first.click()
                page.locator("#results .pin").first.click()
                page.locator("#clear").click()
                page.locator("#level").select_option("A")
                page.locator("#level").select_option("C")
                page.locator("#level").select_option("")
                page.locator("[data-view=list]").click()
                page.locator("[data-view=cards]").click()
                toggle.click()
                expect(panel).to_be_visible()
            page.wait_for_load_state("networkidle")
            assert len(requests) == 1, f"{scenario} expected one submission, got {len(requests)}"
            req = requests[0]
            assert req.method == "POST"
            assert json.loads(req.post_data) == {"url": HOME, "referrer": ""}
            assert page.evaluate("counterOptions") == [["omit", "origin"]]
            assert req.headers.get("referer") == ORIGIN + "/"
            assert "cookie" not in req.all_headers()
        assert not errors, errors
        print("PASS", scenario, url, len(requests), "mock POST")
    finally:
        context.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(args=["--host-resolver-rules=MAP * ~NOTFOUND"])
        try:
            for test_url, mode in [
                (HOME, "ok"),
                (HOME + "methods/nmn/?q=private#private", "ok"),
                (HOME, "invalid"),
                (HOME, "offline"),
                ((ROOT / "index.html").as_uri(), "local"),
            ]:
                test_page(chromium, test_url, mode)
        finally:
            chromium.close()
