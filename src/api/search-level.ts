import type { RouteRequest, RouteResponse, SearchLevel } from "../types/route";

export const SEARCH_LEVELS: { value: SearchLevel; label: string; description: string }[] = [
  { value: "fast", label: "速さ優先", description: "候補を絞って早く検索します" },
  { value: "standard", label: "標準", description: "速さと候補の多さを両立します" },
  { value: "detailed", label: "詳しく", description: "より多くの乗り降りを比較します" },
  { value: "all", label: "すべて比較", description: "参考経路上の利用可能なICの組み合わせを比較します" },
];

export function searchLevelLabel(level: SearchLevel): string {
  return SEARCH_LEVELS.find((option) => option.value === level)?.label ?? "標準";
}

export function nextSearchLevel(level: SearchLevel): SearchLevel | null {
  const index = SEARCH_LEVELS.findIndex((option) => option.value === level);
  return index < 0 ? null : SEARCH_LEVELS[index + 1]?.value ?? null;
}

// Reuse the successful search's coordinates and labels even if the form was edited.
export function refinementRequest(previous: RouteRequest, result: RouteResponse): RouteRequest | null {
  const next = nextSearchLevel(result.search_level ?? previous.search_level ?? "standard");
  if (!next) return null;
  return { ...previous, search_level: next,
    origin_lat: result.origin.lat, origin_lng: result.origin.lng,
    destination_lat: result.destination.lat, destination_lng: result.destination.lng };
}
