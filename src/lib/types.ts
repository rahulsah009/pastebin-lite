export interface Paste {
    id: string;
    content: string;
    created_at: number; // Unix timestamp in ms
    expires_at: number | null; // Unix timestamp in ms
    max_views: number | null;
    remaining_views: number | null;
}

export interface CreatePasteRequest {
    content: string;
    ttl_seconds?: number;
    max_views?: number;
}

export interface CreatePasteResponse {
    id: string;
    url: string;
}

export interface GetPasteResponse {
    content: string;
    remaining_views: number | null;
    expires_at: string | null; // ISO 8601
}

export interface ApiError {
    error: string;
    message?: string;
}
