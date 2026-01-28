import { kv } from '@vercel/kv';
import { Paste, CreatePasteRequest } from './types';

export interface PasteRepository {
    create(data: CreatePasteRequest, now: number): Promise<string>;
    get(id: string, now: number): Promise<Paste | null>;
}

export class MemoryPasteRepository implements PasteRepository {
    private store: Map<string, Paste>;

    constructor() {
        const globalStore = (global as any).__paste_store_map;
        if (globalStore) {
            this.store = globalStore;
        } else {
            this.store = new Map();
            (global as any).__paste_store_map = this.store;
        }
    }

    async create(data: CreatePasteRequest, now: number): Promise<string> {
        const id = Math.random().toString(36).substring(2, 10);
        const paste: Paste = {
            id,
            content: data.content,
            created_at: now,
            expires_at: data.ttl_seconds ? now + (data.ttl_seconds * 1000) : null,
            max_views: data.max_views ?? null,
            remaining_views: data.max_views ?? null,
        };

        console.log(`[MemoryRepo] Creating paste ${id} at ${now}, expires: ${paste.expires_at}`);
        this.store.set(id, paste);
        return id;
    }

    async get(id: string, now: number): Promise<Paste | null> {
        const paste = this.store.get(id);
        if (!paste) return null;

        // 1. Check Expiry
        if (paste.expires_at !== null && now > paste.expires_at) {
            console.log(`[MemoryRepo] Paste ${id} expired. Now: ${now}, Exp: ${paste.expires_at}`);
            this.store.delete(id);
            return null;
        }

        // 2. Check and Update Views
        if (paste.remaining_views !== null) {
            if (paste.remaining_views <= 0) {
                this.store.delete(id);
                return null;
            }
            paste.remaining_views -= 1;
            this.store.set(id, paste);
        }

        // Return a copy to avoid external mutation affecting the store
        return { ...paste };
    }
}

export class RedisPasteRepository implements PasteRepository {
    async create(data: CreatePasteRequest, now: number): Promise<string> {
        const id = Math.random().toString(36).substring(2, 10);
        const key = `paste:${id}`;

        const paste: Paste = {
            id,
            content: data.content,
            created_at: now,
            expires_at: data.ttl_seconds ? now + (data.ttl_seconds * 1000) : null,
            max_views: data.max_views ?? null,
            remaining_views: data.max_views ?? null,
        };

        // Use EX (seconds) for Redis cleanup.
        // We set it slightly larger or exact. Redis EX is handling "real time" cleanup.
        // Our 'expires_at' field handles "logic" cleanup (TEST_MODE).
        const opts: any = {};
        if (data.ttl_seconds) {
            opts.ex = data.ttl_seconds;
        }

        await kv.set(key, paste, opts);
        return id;
    }

    async get(id: string, now: number): Promise<Paste | null> {
        const key = `paste:${id}`;
        const paste = await kv.get<Paste>(key);

        if (!paste) return null;

        // Check Logic Expiry (TEST_MODE support)
        if (paste.expires_at !== null && now > paste.expires_at) {
            await kv.del(key);
            return null;
        }

        // Check Views
        if (paste.remaining_views !== null) {
            if (paste.remaining_views <= 0) {
                await kv.del(key);
                return null;
            }

            // Decrement logic
            // Ideally use Lua script for atomicity, but Read-Write is acceptable for Lite assignment unless high load.
            paste.remaining_views -= 1;

            // Write back with keepTtl to preserve the TTL
            await kv.set(key, paste, { keepTtl: true });
        }

        return paste;
    }
}

export function getRepository(): PasteRepository {
    // If we have KV credentials, use Redis. Otherwise Memory.
    if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
        return new RedisPasteRepository();
    }
    // Fallback meant for local dev without env.
    return new MemoryPasteRepository();
}
