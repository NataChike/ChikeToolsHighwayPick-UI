/** Read the API's user-facing error without converting objects into text. */
export async function readGeocodingResponse<T>(response: Response): Promise<T> {
  let body: unknown;
  try {
    body = await response.json();
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    if (!response.ok) throw new Error(defaultError(response.status), { cause: error });
    throw new Error("検索結果を読み取れませんでした。しばらく待ってから再度お試しください。", { cause: error });
  }

  if (!response.ok) {
    if (body !== null && typeof body === "object" && "detail" in body) {
      const detail = body.detail;
      if (typeof detail === "string" && detail.trim()) {
        // Preserve the backend message exactly, including the no-match guidance.
        throw new Error(detail);
      }
    }
    throw new Error(defaultError(response.status));
  }

  return body as T;
}

function defaultError(status: number): string {
  if (status === 429) {
    return "検索回数の上限に達しました。しばらく待ってから再度お試しください。";
  }
  if (status === 422) return "入力内容を確認して、再度検索してください。";
  return `リクエストに失敗しました (${status})`;
}
