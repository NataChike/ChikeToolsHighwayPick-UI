export interface Interchange {
    name: string;
    entrance_lat: number;
    entrance_lng: number;
    exit_lat: number;
    exit_lng: number;
    type: string;
    order: number;
    here_matched: boolean;
}