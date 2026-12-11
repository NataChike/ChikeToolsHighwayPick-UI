import type { GeocodingRequest, GeocodingResponse } from "../types/geocoding";
import { readGeocodingResponse } from "./geocoding-response";

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";
// Backend calculation timeout: 300 seconds; allow room for geocoding and transfer.
const TIMEOUT_MS = 330_000;

export async function geocodeLocation(body: GeocodingRequest): Promise<GeocodingResponse> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
        const response = await fetch(`${BASE_URL}/api/highway-pick/geocoding/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...body, summary_only: true }),
            signal: controller.signal,
        });
        return await readGeocodingResponse<GeocodingResponse>(response);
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
