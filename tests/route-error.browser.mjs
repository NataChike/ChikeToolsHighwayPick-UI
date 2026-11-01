// Start `npm run preview -- --host 127.0.0.1 --port 4173` before running this test.
import assert from "node:assert/strict";
import puppeteer from "puppeteer";

const base = process.env.UI_TEST_URL ?? "http://127.0.0.1:4173/highway-pick/";
const origin = new URL(base).origin;
const message = "施設名、住所がヒットしませんでした。住所の番地を無くすなどして、より抽象的なキーワードで再度検索してみてください。";
const browser = await puppeteer.launch({ headless: true, args: process.getuid?.() === 0 ? ["--no-sandbox", "--disable-dev-shm-usage"] : [] });
try {
  const page = await browser.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(String(error)));
  let status = 422;
  await page.setRequestInterception(true);
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname === "/api/highway-pick/route/") {
      assert.equal(request.method(), "POST");
      assert.equal(JSON.parse(request.postData()).origin, "東京駅");
      void request.respond({ status, contentType: status === 502 ? "text/html" : "application/json",
        body: status === 502 ? "<html>Bad Gateway</html>" : JSON.stringify({ detail: message }) });
    } else if (url.origin !== origin) {
      // Do not contact ad/analytics services during this local test.
      void request.abort();
    } else {
      void request.continue();
    }
  });
  for (const [width, nextStatus] of [[1280, 422], [1280, 503], [1280, 502], [390, 422]]) {
    status = nextStatus;
    await page.setViewport({ width, height: 900 });
    await page.goto(base, { waitUntil: "networkidle0" });
    await page.type("#origin", "東京駅");
    await page.type("#destination", "宇都宮駅");
    await page.click('button[type="submit"]');
    await page.waitForSelector('[role="alert"] span', { timeout: 10000 });
    const rendered = await page.$eval('[role="alert"] span', (element) => element.textContent);
    assert.equal(rendered, status === 502 ? "リクエストに失敗しました (502)" : message);
    assert.equal(await page.$eval('button[type="submit"]', (button) => button.disabled), false);
    console.log(`Rendered UI: width=${width}, HTTP=${status}, exact message OK`);
  }
  assert.deepEqual(pageErrors, []);
} finally {
  await browser.close();
}
