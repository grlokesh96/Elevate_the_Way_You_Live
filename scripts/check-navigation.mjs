import assert from "node:assert/strict";
import { createRequire } from "node:module";

// Optional browser harness. Install Playwright in the test environment only.
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: process.env.TEST_STATIC_FALLBACK === "1" ? ["--disable-webgl"] : [],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const header = page.locator("header").first();
  const toggle = header.locator("button[aria-controls='mobile-navigation']");
  const menu = page.locator("#mobile-navigation");
  const locked = () =>
    page.evaluate(() => getComputedStyle(document.body).overflow === "hidden");

  await page.goto(process.env.BASE_URL || "http://127.0.0.1:3000", {
    waitUntil: "domcontentloaded",
  });
  // Exercise the menu without waiting for the hero scene to finish.
  await toggle.tap();
  await menu.waitFor();
  assert.ok(await locked());
  await page.setViewportSize({ width: 1280, height: 800 });
  await menu.waitFor({ state: "detached" });
  assert.ok(!(await locked()));

  async function scroll(y, expectedTop) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForFunction(
      (expected) => {
        const rect = document.querySelector("header").getBoundingClientRect();
        return Math.abs(rect.top - expected) < 1;
      },
      expectedTop,
      { timeout: 4000 },
    );
  }

  for (const width of [
    320, 375, 390, 430, 768, 1024, 1280, 1366, 1440, 1920, 2560,
  ]) {
    await page.setViewportSize({ width, height: 800 });
    await scroll(
      0,
      await page
        .locator("#elevora-announcement")
        .evaluate((el) => el.offsetHeight),
    );
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
    assert.equal(
      await page.evaluate(
        () => getComputedStyle(document.documentElement).scrollBehavior,
      ),
      "auto",
    );
    if (width < 1280) {
      await toggle.tap();
      await menu.waitFor();
      await page.keyboard.press("Escape");
      await menu.waitFor({ state: "detached" });
      assert.ok(!(await locked()));
      await toggle.blur();
    }
    await scroll(580, -80);
    await scroll(545, 0);
    console.log("Passed", width);
  }
  await scroll(
    0,
    await page
      .locator("#elevora-announcement")
      .evaluate((el) => el.offsetHeight),
  );
  await page.locator('a[href="#properties"]').first().click();
  await page.waitForFunction(
    () =>
      Math.abs(
        document.querySelector("#properties").getBoundingClientRect().top - 80,
      ) < 1,
  );
  await page.setViewportSize({ width: 844, height: 390 });
  await toggle.tap();
  await menu.waitFor();
  assert.ok((await menu.boundingBox()).height >= 300);
  await menu.locator('a[href="/properties"]').click();
  await page.waitForURL("**/properties");
  assert.ok(!(await locked()));
  await page.goBack();
  assert.ok(!(await locked()));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
