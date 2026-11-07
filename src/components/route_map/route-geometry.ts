import type { CoursePattern } from "../../types/courcePattern";

export type MapPoint = [number, number];
export const ROUTE_SEGMENTS = [
  { key: "approach", label: "一般道（出発 → 入口）", color: "#1565a7" },
  { key: "highway", label: "高速道路", color: "#8b3eb2" },
  { key: "departure", label: "一般道（出口 → 到着）", color: "#bb570b" },
] as const;

export function decodePolyline6(encoded: string): MapPoint[] {
  if (!encoded || encoded.length > 2_000_000) throw new Error("経路形状が空か大きすぎます。");
  let index = 0;
  let latitude = 0;
  let longitude = 0;
  const points: MapPoint[] = [];
  function readDelta(): number {
    let result = 0;
    let shift = 0;
    while (index < encoded.length) {
      const byte = encoded.charCodeAt(index++) - 63;
      if (byte < 0 || byte > 63 || shift > 30) throw new Error("経路形状の形式が不正です。");
      result += (byte & 31) * 2 ** shift;
      if (result > 2_147_483_647) throw new Error("経路形状の値が不正です。");
      if (byte < 32) return result % 2 ? -Math.floor(result / 2) - 1 : result / 2;
      shift += 5;
    }
    throw new Error("経路形状が途中で途切れています。");
  }
  while (index < encoded.length) {
    latitude += readDelta();
    longitude += readDelta();
    const point: MapPoint = [latitude / 1_000_000, longitude / 1_000_000];
    if (Math.abs(point[0]) > 90 || Math.abs(point[1]) > 180) throw new Error("経路形状が地図の範囲外です。");
    points.push(point);
    if (points.length > 500_000) throw new Error("経路形状の点が多すぎます。");
  }
  if (points.length < 2) throw new Error("経路形状の点が不足しています。");
  return points;
}

export function hasRouteGeometry(pattern: CoursePattern): boolean {
  return ROUTE_SEGMENTS.every(({ key }) => Boolean(pattern[key].geometry_polyline6));
}

export function mapRouteSegments(pattern: CoursePattern) {
  return ROUTE_SEGMENTS.map((segment) => ({ ...segment,
    points: decodePolyline6(pattern[segment.key].geometry_polyline6 ?? "") }));
}
