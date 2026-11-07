export interface SegmentResult{
    distance_km: number;
    duration_min: number;
    toll_yen: number | null;
    geometry_polyline6?: string | null;
}