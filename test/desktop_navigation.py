"""Run with python -B test/desktop_navigation.py --root <integrated checkout>."""
import argparse
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

from desktop_smoke import HERE, native_store, offline_page

PLANETS = ["Moon", "Saturn", "Earth", "Mars", "Neptune", "Jupiter"]
DOCK = 'footer > nav.orbitDock[aria-label="Planets"]'


def check_layout(page, dock, width, height):
    page.set_viewport_size({"width": width, "height": height})
    page.evaluate("() => document.fonts.ready")
    box = dock.bounding_box()
    assert 0 <= box["x"] and box["x"] + box["width"] <= width, box
    assert abs(box["x"] + box["width"] / 2 - width / 2) <= 2, box
    assert height / 2 < box["y"] and box["y"] + box["height"] <= height, box
    content = page.locator("main .content").bounding_box()
    assert content["y"] + content["height"] <= box["y"], (content, box)
    right = box["x"]
    for button in dock.locator("button").all():
        expect(button.locator("svg, span.orb")).to_be_visible()
        rect = button.bounding_box()
        assert rect["width"] >= 32 and rect["height"] >= 40, rect
        assert rect["x"] >= right and rect["y"] >= box["y"], (rect, box)
        right = rect["x"] + rect["width"]
        assert right <= box["x"] + box["width"], (rect, box)
        assert rect["y"] + rect["height"] <= box["y"] + box["height"], (rect, box)
        assert button.evaluate("""b => {
          const r = b.getBoundingClientRect()
          return b.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2))
        }"""), button.get_attribute("data-act")
    print(f"PASS {width}x{height} centered, unobstructed controls")


def navigation(page):
    dock = page.locator(DOCK)
    create = page.locator('main [data-act="edit"]')
    destinations = dock.locator("button.destination")
    selected = destinations.and_(page.locator('[aria-current="true"]'))

    def check_planet(index):
        expect(page.locator("main h1")).to_have_text(PLANETS[index])
        expect(create).to_have_text("Create Space")
        content = page.locator("main .content").inner_text()
        assert " ".join(content.split()) == PLANETS[index] + " Create Space", content
        expect(selected).to_have_count(1)
        expect(selected).to_have_attribute("data-act", f"pick:{index}")
        expect(dock.locator('.destination[aria-current="false"]')).to_have_count(5)
        expect(page.locator("#planets")).to_have_attribute("data-hero", str(index))

    expect(dock).to_be_visible()
    expect(page.locator("footer .position")).to_have_count(0)
    expect(page.locator("footer")).to_have_text("")
    actions = ["previous", *(f"pick:{i}" for i in range(6)), "next"]
    buttons = dock.locator(":scope > button")
    assert buttons.evaluate_all("bs => bs.map(b => b.dataset.act)") == actions
    for button, name in zip(buttons.all(), ["Previous planet", *PLANETS, "Next planet"]):
        expect(button).to_have_accessible_name(name)
        expect(button).to_have_attribute("title", name)
    expect(dock.locator("button.nav svg")).to_have_count(2)
    expect(dock.locator("button.destination > span.orb")).to_have_count(6)
    check_planet(0)
    create.focus()
    page.keyboard.press("Tab")
    expect(buttons.first).to_be_focused()
    page.keyboard.press("Tab")
    expect(selected).to_be_focused()
    for key, index in [("ArrowLeft", 5), ("ArrowRight", 0)]:
        page.keyboard.press(key)
        check_planet(index)
        expect(selected).to_be_focused()
        assert selected.evaluate("""b => b.matches(':focus-visible') &&
          (getComputedStyle(b).outlineStyle !== 'none' || getComputedStyle(b).boxShadow !== 'none')""")
    page.keyboard.press("Tab")
    expect(buttons.last).to_be_focused()
    buttons.first.click()
    check_planet(5)
    buttons.last.click()
    check_planet(0)
    print("PASS empty content, labels, keyboard focus and wraparound")

    for size in [(1280, 800), (800, 600), (400, 550)]:
        check_layout(page, dock, *size)
    for index in [1, 2, 3, 4, 5, 0]:
        destinations.nth(index).click()
        check_planet(index)
    print("PASS all six direct selections at minimum size")

    create.click()
    page.fill("#subject", "Chemistry")
    page.fill("#task", "Review chapter six")
    page.click('[data-act="saveSpace"]')
    expect(selected).to_have_accessible_name("Moon · Chemistry")
    check_layout(page, dock, 400, 550)
    page.click('main [data-act="enter"]')
    expect(page.locator('main [data-act="ready"]')).to_be_visible()
    expect(dock).to_have_count(0)
    page.click('main [data-act="back"]')
    expect(selected).to_have_attribute("data-act", "pick:0")
    print("PASS named space, orbit-only visibility and return")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=HERE.parent)
    desktop = parser.parse_args().root.resolve() / "apps/desktop"
    if not __debug__ or not (desktop / "host.cjs").is_file():
        parser.error("Use normal Python assertions and an integrated desktop checkout.")
    errors, launches = [], []
    with TemporaryDirectory(prefix="lunlo-nav-") as temp, sync_playwright() as pw:
        with native_store(desktop, Path(temp), launches) as store:
            browser = pw.chromium.launch(channel="msedge")
            try:
                navigation(offline_page(browser, store, errors))
            finally:
                browser.close()
                if errors:
                    print("Browser errors:", errors)
    assert not errors and not launches, (errors, launches)


if __name__ == "__main__":
    main()
