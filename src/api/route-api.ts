import type { RouteRequest, RouteResponse } from "../types/route";

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";
const TIMEOUT_MS = 90_000; // 90秒。IC/JCTが多いルートは計算に時間がかかることがある

export async function getRoute(body: RouteRequest): Promise<RouteResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/api/highway-pick/route/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") {
      throw new Error(
        "応答がありません(90秒でタイムアウトしました)。検出されたIC/JCTが多すぎる可能性があります。"
      );
    }
    throw new Error(`サーバーに接続できませんでした: ${e instanceof Error ? e.message : String(e)}`);
  } finally {
    clearTimeout(timeoutId);
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    if (res.status === 429) {
      throw new Error(errBody.detail || "検索回数の上限に達しました。しばらく待ってから再度お試しください。");
    }
    throw new Error(errBody.detail || `リクエストに失敗しました (${res.status})`);
  }

  return res.json();
}
