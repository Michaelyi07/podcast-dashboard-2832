"""Playwright demo recorder for AC1/AC-deliverables evidence.

Serves nothing itself: start `npm run preview -- --port 4199` first, then run
    python tools/record_demo.py 4199
Produces (in evidence/):
    screen_recording.webm   - real browser video: 7d -> 30d switch (cards +
                              trend chart change), drawer open/close, back to 7d
    screenshot_full_7d.png  - full page, last 7 days
    screenshot_full_30d.png - full page, last 30 days
    screenshot_drawer.png   - detail drawer open (10-tier retention curve)
"""
import pathlib
import sys

from playwright.sync_api import sync_playwright

EVIDENCE = pathlib.Path(__file__).resolve().parents[1] / "evidence"
PORT = sys.argv[1] if len(sys.argv) > 1 else "4199"
BASE = f"http://localhost:{PORT}"  # vite preview binds ::1; 127.0.0.1 refuses


def main() -> None:
    EVIDENCE.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(
            viewport={"width": 1440, "height": 900},
            record_video_dir=str(EVIDENCE),
            record_video_size={"width": 1280, "height": 800},
        )
        page = context.new_page()
        page.goto(f"{BASE}/podcast/dashboard", wait_until="networkidle")
        page.wait_for_selector('[data-testid="metric-cards"]')
        page.wait_for_timeout(1200)

        # 1. full page, last 7 days
        page.screenshot(path=str(EVIDENCE / "screenshot_full_7d.png"), full_page=True)

        # 2. switch to last 30 days (recorded): cards + trend chart change
        page.click('[data-testid="range-selector"]')
        page.get_by_text("Last 30 days", exact=True).click()
        page.wait_for_timeout(2000)
        page.screenshot(path=str(EVIDENCE / "screenshot_full_30d.png"), full_page=True)

        # 3. open the detail drawer (retention curve visible)
        page.click('[data-testid="episode-link-ep-0001"]')
        page.wait_for_selector(".t-drawer", timeout=20000)
        page.wait_for_timeout(2500)
        page.screenshot(path=str(EVIDENCE / "screenshot_drawer.png"), full_page=True)

        # 4. close drawer via its close button (Escape does not close TDesign drawers)
        page.click(".t-drawer__close-btn")
        page.wait_for_selector(".t-drawer", state="detached", timeout=15000)
        page.wait_for_timeout(500)
        page.click('[data-testid="range-selector"]')
        page.get_by_text("Last 7 days", exact=True).click()
        page.wait_for_timeout(2000)

        video = page.video
        context.close()
        if video:
            path = video.path()
            target = EVIDENCE / "screen_recording.webm"
            pathlib.Path(path).replace(target)
            print(f"video saved: {target} ({target.stat().st_size} bytes)")
        browser.close()
        for name in ("screenshot_full_7d.png", "screenshot_full_30d.png", "screenshot_drawer.png"):
            f = EVIDENCE / name
            print(f"{name}: {f.stat().st_size} bytes")


if __name__ == "__main__":
    main()
