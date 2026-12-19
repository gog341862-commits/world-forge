import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const server = await preview({ preview: { host: "127.0.0.1", port: 4173 } });
  try {
    for (const mode of ["prototype", "desktop", "touch"]) {
      console.log(mode);
      const touch = mode === "touch";
      const page = await browser.newPage({
        hasTouch: touch,
        viewport: touch
          ? { width: 390, height: 820 }
          : { width: 920, height: 600 },
      });
      const errors = [];
      page.on("pageerror", (e) => {
        errors.push(e.message);
        console.error(e.message);
      });
      if (mode === "prototype") {
        await page.route("**/cdn.babylonjs.com/babylon.js", (r) =>
          r.fulfill({ path: "node_modules/babylonjs/babylon.js" }),
        );
        await page.route("**/prototype/", (r) =>
          r.fulfill({ path: "prototype/index.html" }),
        );
      }
      await page.goto(
        server.resolvedUrls.local[0] +
          (mode === "prototype" ? "prototype/" : ""),
      );
      const expectText = (s, t) =>
        page.locator(s).filter({ hasText: t }).waitFor({ timeout: 10000 });
      if (mode !== "prototype") await expectText("#coords", "X");
      else await page.waitForTimeout(600);
      if (touch) {
        await page.tap("#place");
        await expectText("#status", "Деталей: 1");
        await page.tap("#undo");
        await expectText("#status", "Деталей: 0");
        await page.tap("#redo");
        await page.tap("#save");
        await page.reload();
        await expectText("#status", "Деталей: 1");
        await page.tap("#spawncar");
        await page.tap("#driveTouch");
        await expectText("#coords", "За рулём");
      } else {
        await page.keyboard.press("v");
        await expectText("#camera", "1-е");
        await page.keyboard.press("v");
        await page.mouse.click(700, 340);
        await expectText("#status", "Деталей: 1");
        if (mode === "desktop") {
          await page.keyboard.press("Control+z");
          await page.click("[data-part=frame]");
          await page.keyboard.press("f");
          await expectText("#status", "Деталей: 1");
          await page.click("#mode");
          await page.click("#mode");
          let count = 1;
          for (const part of [
            "wheel",
            "wheel",
            "wheel",
            "wheel",
            "seat",
            "engine",
          ]) {
            await page.click("[data-part=" + part + "]");
            await expectText("#coords", /порт [1-6]/);
            console.log(
              part,
              await page.textContent("#coords"),
              await page.textContent("#status"),
            );
            await page.keyboard.press("f");
            await expectText("#status", "Деталей: " + ++count);
          }
          await expectText("#status", "Деталей: 7");
          await page.click("#assemble");
        } else await page.click("#spawncar");
        await expectText("#status", "Машина создана");
        await page.keyboard.press("g");
        if (mode === "desktop") await expectText("#coords", "За рулём");
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await server.close();
  }
} finally {
  await browser.close();
}
