import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";

const asModule = (source) => "data:text/javascript;base64," + Buffer.from(stripTypeScriptTypes(source)).toString("base64");
const responseUrl = asModule(readFileSync(new URL("../src/api/route-response.ts", import.meta.url), "utf8"));
const { readRouteResponse } = await import(responseUrl);
const routeSource = readFileSync(new URL("../src/api/route-api.ts", import.meta.url), "utf8")
  .replace('"./route-response"', JSON.stringify(responseUrl))
  .replace("import.meta.env.VITE_API_BASE_URL", '""');
const { getRoute } = await import(asModule(routeSource));
const message = "施設名、住所がヒットしませんでした。住所の番地を無くすなどして、より抽象的なキーワードで再度検索してみてください。";
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });

for (const status of [422, 503, 502]) {
  test(`preserve exact API message on HTTP ${status}`, async () => {
    await assert.rejects(readRouteResponse(json({ detail: message }, status)), { message });
  });
}
test("preserve rate-limit message", async () => {
  await assert.rejects(readRouteResponse(json({ detail: "少し待ってください。" }, 429)), { message: "少し待ってください。" });
});
test("validation arrays are not rendered as object Object", async () => {
  await assert.rejects(readRouteResponse(json({ detail: [{ msg: "invalid" }] }, 422)), { message: "入力内容を確認して、再度検索してください。" });
});
test("HTML proxy error has a readable fallback", async () => {
  await assert.rejects(readRouteResponse(new Response("<html>Bad Gateway</html>", { status: 502 })), { message: "リクエストに失敗しました (502)" });
});
test("empty detail and missing detail use status fallback", async () => {
  for (const detail of ["", null, {}, undefined]) {
    await assert.rejects(readRouteResponse(json({ detail }, 503)), { message: "リクエストに失敗しました (503)" });
  }
});
test("successful route payload is unchanged", async () => {
  const payload = { patterns: [], origin: { lat: 35, lng: 139 } };
  assert.deepEqual(await readRouteResponse(json(payload)), payload);
});
test("invalid successful JSON is explained", async () => {
  await assert.rejects(readRouteResponse(new Response("invalid")), /検索結果を読み取れませんでした/);
});
test("request and API failure reach the existing UI catch unchanged", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/api/highway-pick/route/");
    assert.deepEqual(JSON.parse(options.body), { origin: "東京駅", destination: "宇都宮駅", summary_only: true });
    return json({ detail: message }, 422);
  });
  await assert.rejects(getRoute({ origin: "東京駅", destination: "宇都宮駅" }), { message });
});
test("network errors are readable", async (t) => {
  t.mock.method(globalThis, "fetch", async () => { throw new TypeError("Failed to fetch"); });
  await assert.rejects(getRoute({ origin: "a", destination: "b" }), /サーバーに接続できませんでした/);
});
test("abort and timeout use the 330-second message, with cleanup", async (t) => {
  const timers = [];
  t.mock.method(globalThis, "setTimeout", (callback, milliseconds) => {
    assert.equal(milliseconds, 330000);
    timers.push(callback);
    return 123;
  });
  const clear = t.mock.method(globalThis, "clearTimeout", (id) => assert.equal(id, 123));
  t.mock.method(globalThis, "fetch", async () => {
    timers[0]();
    throw new DOMException("aborted", "AbortError");
  });
  await assert.rejects(getRoute({ origin: "a", destination: "b" }), /330秒でタイムアウト/);
  assert.equal(clear.mock.callCount(), 1);
});
test("search level and resolved coordinates are sent to the API", async (t) => {
  const body = { origin: "東京駅", destination: "宇都宮駅", search_level: "detailed",
    origin_lat: 35.7, origin_lng: 139.8, destination_lat: 36.5, destination_lng: 140 };
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    assert.deepEqual(JSON.parse(options.body), { ...body, summary_only: true });
    return json({ search_level: "detailed", patterns: [] });
  });
  assert.equal((await getRoute(body)).search_level, "detailed");
});
