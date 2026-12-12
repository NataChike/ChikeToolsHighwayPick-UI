export interface AddressSuggestResponse {
    place_id: number | null;
    licence?: string | null;
    osm_type: string | null;
    osm_id: number | null;
    lat: string;
    lon: string;
    category: string | null;
    type: string | null;
    place_rank?: number | null;
    importance?: number | null;
    addresstype?: string | null;
    name: string | null;
    display_name: string;
    address: Record<string, unknown> | null;
    boundingbox: string[] | null;
}

export type AddressSuggestList = AddressSuggestResponse[];