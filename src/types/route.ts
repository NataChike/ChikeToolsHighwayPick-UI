import type { CoursePattern } from "./courcePattern";
import type { Interchange } from "./interchange";
import type { LatLng } from "./latLng";

export interface RouteRequest {
  origin: string; // 住所 or 施設名(自由入力)。表示用ラベルとしても使う
  destination: string;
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
  interchanges: Interchange[];
  patterns: CoursePattern[];
}
