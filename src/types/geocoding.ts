import type { LatLng } from "./latLng";


export interface GeocodingRequest {
    origin: string; // 住所 or 施設名(自由入力)。表示用ラベルとしても使う
    destination: string;

    destination_lat?: number;
    destination_lng?: number;
    // 「現在地」ボタンで取得した座標。指定時はGeocodingをスキップしてそのまま使う
    origin_lat?: number;
    origin_lng?: number;
}

export interface GeocodingResponse {
    origin_results: GeocodingResult[];
    destination_results: GeocodingResult[];
    origin_count: number;
    destination_count: number;
}

export interface GeocodingResult {
    coordinates: LatLng;
    address: string;
}