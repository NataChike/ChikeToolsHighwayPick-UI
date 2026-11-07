import type { SegmentResult } from "./segmentResult";

export interface CoursePattern{
    entry: string;
    exit: string;
    entry_lat: number;
    entry_lng: number;
    exit_lat: number;
    exit_lng: number;
    approach: SegmentResult;
    highway: SegmentResult;
    departure: SegmentResult;
    total_distance_km: number;
    total_duration_min: number;
    total_toll_yen: number;
    detail_token?: string | null;
    map_paths?: [number, number][][] | null;
    pricing_note?: string | null;
}
