import type { AddressSuggestList } from "../types/addressSuggest";

export async function fetchAddressSuggestions(
    query: string,
    signal?: AbortSignal
): Promise<AddressSuggestList> {
    const params = new URLSearchParams({ query });

    const response = await fetch(
        `/api/highway-pick/address-suggest/?${params.toString()}`,
        {
            method: "POST",
            signal,
        }
    );

    if (!response.ok) {
        throw new Error("住所候補の取得に失敗しました");
    }

    return response.json();
}