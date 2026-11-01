import type { CoursePattern } from "./courcePattern";
import type { Interchange } from "./interchange";
import type { LatLng } from "./latLng";

export type SearchLevel = "fast" | "standard" | "detailed" | "all";

export interface RouteRequest {
  origin: string; // 住所 or 施設名(自由入力)。表示用ラベルとしても使う
  destination: string;
  search_level?: SearchLevel;
  destination_lat?: number;
  destination_lng?: number;
  // 「現在地」ボタンで取得した座標。指定時はGeocodingをスキップしてそのまま使う
  origin_lat?: number;
  origin_lng?: number;
}

export interface RouteResponse {
  origin: LatLng;
  destination: LatLng;
  fastest_route_distance_km: number;
  fastest_route_duration_min: number;
  fastest_route_toll_yen: number | null;
  toll_estimation_note: string | null;
  search_level?: SearchLevel;
  search_summary?: {
    detected_ic_count: number;
    available_ic_count: number;
    selected_ic_count: number;
    candidate_pairs: number;
    all_candidate_pairs: number;
  } | null;
  interchanges: Interchange[];
  patterns: CoursePattern[];
}
