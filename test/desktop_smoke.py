"""Offline renderer + native store smoke. Run with Python and Playwright on Windows."""
import argparse
from base64 import b64decode
from contextlib import contextmanager
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from uuid import UUID, uuid4

from playwright.sync_api import expect, sync_playwright

HERE = Path(__file__).resolve().parent
ORIGIN = "https://lunlo.test"
URL = "https://example.invalid/lesson"
NOTE = "Continue from problem 12"
TASK = "Review chapter 6"


@contextmanager
def native_store(desktop, directory, launches):
    command = ["node", HERE / "desktop-store.cjs", desktop, directory]
    with subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          text=True, encoding="utf-8") as process:
        def call(method, *args):
            print(json.dumps([method, *args]), file=process.stdin, flush=True)
            for line in process.stdout:
                reply = json.loads(line)
                if "launch" in reply:
                    launches.append(reply["launch"])
                elif "error" in reply:
                    raise RuntimeError(reply["error"])
                else:
                    return reply["value"]
            raise RuntimeError("Store exited before responding")

        try:
            yield call
        finally:
            process.stdin.close()
            process.wait(timeout=5)
            assert process.returncode == 0


def offline_page(browser, call, errors):
    page = browser.new_page(viewport={"width": 1280, "height": 800},
                            service_workers="block", reduced_motion="reduce")
    page.set_default_timeout(12000)

    def serve(route):
        url = urlsplit(route.request.url)
        if (url.scheme, url.netloc) != ("https", "lunlo.test") or route.request.method != "GET":
            errors.append(f"Unexpected request {url.hostname}")
            return route.abort()
        response = call("asset", url.path)
        if response["status"] != 200:
            errors.append(f"Asset unavailable {url.path}")
        route.fulfill(status=response["status"], headers=response["headers"],
                      body=b64decode(response["body"]))

    page.context.route("**/*", serve)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("popup", lambda _: errors.append("Unexpected popup"))
    page.expose_function("desktopCall", call)
    page.add_init_script("""
        window.lunlo = Object.freeze(Object.fromEntries(
          ['load','save','pick','register','open','forget'].map(
            key => [key, (...args) => window.desktopCall(key, ...args)])))
    """)
    page.clock.set_fixed_time("2030-01-01T12:00:00Z")
    page.goto(ORIGIN + "/index.html")
    return page


def smoke(desktop, directory, browser):
    errors, launches, opens = [], [], []
    worksheet = directory / "Worksheet.pdf"
    worksheet.write_bytes(b"%PDF-1.4\n%%EOF\n")
    with native_store(desktop, directory, launches) as store:
        assert store("load") is None

        def bridge(method, *args):
            if method == "open":
                opens.append(args)
            return store(method, *args)

        page = offline_page(browser, bridge, errors)
        try:
            journey(page, worksheet, launches, opens)
        finally:
            if errors:
                print("Browser errors:", errors)
            page.close()
        assert not errors, errors
        assert all(UUID(operation).version == 4 for _, operation in opens)
        assert len(set(operation for _, operation in opens)) == len(opens)
        assert launches == ["url"], launches

    with native_store(desktop, directory, launches) as restarted:
        saved = restarted("load")
        assert saved["spaces"][0]["note"] == NOTE and saved["run"] is None
        assert saved["spaces"][0]["resources"] == []
        for resource, operation in opens:
            assert restarted("open", resource, operation)["status"] == "skipped"
            assert restarted("open", resource, str(uuid4()))["status"] == "failed"
        assert launches == ["url"], "Replay launched a resource after restart"
    print("PASS persisted note and no duplicate launch on store restart")


def main():
    if not __debug__:
        raise SystemExit("Run without Python optimization so all assertions execute.")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=HERE.parent)
    parser.add_argument("--channel", default="msedge")
    args = parser.parse_args()
    desktop = args.root.resolve() / "apps/desktop"
    for file in ["ui/index.html", "native/store.cjs", "host.cjs"]:
        if not (desktop / file).is_file():
            parser.error(f"Missing {file}. Use --root with an integrated checkout.")
    with TemporaryDirectory(prefix="lunlo-qa-") as temp, sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel=args.channel)
        try:
            print("Browser", browser.version)
            smoke(desktop, Path(temp), browser)
        finally:
            browser.close()


def journey(page, worksheet, launches, opens):
    def click(action):
        page.locator(f'[data-act="{action}"]:visible').click()

    main = page.locator("main")
    dialog = page.locator("dialog")
    timer = page.get_by_role("timer")
    expect(main).to_contain_text("Create Space")
    click("edit")
    click("saveSpace")
    expect(dialog).to_contain_text("Enter a subject")
    page.fill("#subject", "Chemistry")
    page.fill("#task", TASK)
    page.fill("#minutes", "25")
    click("saveSpace")
    expect(main).to_contain_text(TASK)
    page.reload()
    expect(main).to_contain_text("Chemistry")
    click("enter")
    expect(main.locator('[data-act="resources"]')).to_have_count(1)
    click("resources")
    click("add")
    page.select_option("#kind", label="App")
    click("register")
    expect(dialog).to_contain_text("Add material")
    page.select_option("#kind", label="File")
    click("register")
    expect(dialog).to_contain_text("Worksheet")
    click("add")
    page.fill("#label", "Reading")
    page.fill("#url", "http://example.invalid/lesson")
    click("register")
    expect(dialog).to_contain_text("without credentials")
    page.fill("#url", URL)
    click("register")
    expect(dialog.locator(".materialRow")).to_have_count(2)
    click("map:1")
    page.fill("#label", "Lesson")
    click("updateItem:1")
    expect(dialog).to_contain_text("Lesson")
    page.keyboard.press("Escape")
    expect(dialog).not_to_be_visible()
    assert not opens
    print("PASS create, reload, cancel picker, validate link and edit materials")

    worksheet.unlink()
    click("ready")
    expect(main).to_contain_text("1 of 2 opened")
    lines = main.locator(".launchLine")
    expect(lines.filter(has_text="Worksheet")).to_contain_text("Failed")
    expect(lines.filter(has_text="Lesson")).to_contain_text("Opened")
    expect(timer).to_have_count(0)
    assert len(opens) == 2 and launches == ["url"]
    page.reload()
    expect(main).to_contain_text("1 of 2 opened")
    print("PASS partial Ready and recovery without starting focus")

    click("continue")
    expect(timer).to_have_text("25:00")
    expect(main).to_contain_text(TASK)
    page.clock.set_fixed_time("2030-01-01T12:07:00Z")
    page.reload()
    expect(timer).to_have_text("18:00")
    click("exit")
    expect(dialog).to_contain_text("Keep studying")
    page.keyboard.press("Escape")
    expect(timer).to_have_text("18:00")
    click("exit")
    page.fill("#note", NOTE)
    click("end")
    expect(timer).to_have_count(0)
    page.reload()
    click("enter")
    expect(main).to_contain_text(NOTE)
    assert len(opens) == 2
    print("PASS deadline across reload, cancel and confirm early exit, resume note")

    click("resources")
    for index in [1, 0]:
        click(f"map:{index}")
        click(f"forget:{index}")
        click(f"deleteItem:{index}")
        expect(dialog.locator(".materialRow")).to_have_count(index)
    page.keyboard.press("Escape")
    click("ready")
    expect(main).to_contain_text("Ready to study")
    page.locator('[data-act="continue"]').press("Enter")
    expect(timer).to_have_text("25:00")
    page.clock.set_fixed_time("2030-01-01T12:33:00Z")
    page.reload()
    expect(timer).to_have_text("00:00")
    click("finishTimer")
    expect(page.locator("#note")).to_have_value(NOTE)
    click("finish")
    expect(main).to_contain_text("Enter space")
    assert len(opens) == 2
    print("PASS removal, empty Ready and restart past the deadline")


if __name__ == "__main__":
    main()
