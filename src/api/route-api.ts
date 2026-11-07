import type { RouteRequest, RouteResponse } from "../types/route";
import { readRouteResponse } from "./route-response";

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";
// Backend calculation timeout: 300 seconds; allow room for geocoding and transfer.
const TIMEOUT_MS = 330_000;

export async function getRoute(body: RouteRequest): Promise<RouteResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${BASE_URL}/api/highway-pick/route/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, summary_only: true }),
      signal: controller.signal,
    });
    return await readRouteResponse<RouteResponse>(response);
  } catch (error) {
    if (controller.signal.aborted || (error instanceof Error && error.name === "AbortError")) {
      throw new Error("応答がありません（330秒でタイムアウトしました）。しばらく待ってから再度お試しください。", { cause: error });
    }
    if (error instanceof TypeError) {
      throw new Error("サーバーに接続できませんでした。通信状態を確認して、再度お試しください。", { cause: error });
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
