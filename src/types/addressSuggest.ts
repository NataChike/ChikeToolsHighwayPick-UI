export interface AddressSuggestResponse {
    lat: string;
    lon: string;
    suggestion_label: string;
}

export type AddressSuggestList = AddressSuggestResponse[];