import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/repository';
import { getDeterministicNow } from '@/lib/utils';
import { CreatePasteRequest } from '@/lib/types';

export async function POST(req: NextRequest) {
    try {
        // Check Content-Type? Prompt says "Valid JSON with correct Content-Type".
        // Next.js req.json() handles parsing.

        let body;
        try {
            body = await req.json();
        } catch (e) {
            return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
        }

        // Validation
        if (!body.content || typeof body.content !== 'string' || body.content.length === 0) {
            // Prompt: "must be a non-empty string"
            return NextResponse.json({ error: 'content is required and must be a non-empty string' }, { status: 400 });
        }

        // Constraints
        if (body.ttl_seconds !== undefined && body.ttl_seconds !== null) {
            if (!Number.isInteger(body.ttl_seconds) || body.ttl_seconds < 1) {
                return NextResponse.json({ error: 'ttl_seconds must be an integer >= 1' }, { status: 400 });
            }
        }

        if (body.max_views !== undefined && body.max_views !== null) {
            if (!Number.isInteger(body.max_views) || body.max_views < 1) {
                return NextResponse.json({ error: 'max_views must be an integer >= 1' }, { status: 400 });
            }
        }

        const payload: CreatePasteRequest = {
            content: body.content,
            ttl_seconds: body.ttl_seconds,
            max_views: body.max_views
        };

        const repo = getRepository();
        const now = await getDeterministicNow();
        const id = await repo.create(payload, now);

        // Construct URL
        const host = req.headers.get('host') || 'localhost:3000';
        const protocol = host.includes('localhost') ? 'http' : 'https';
        const url = `${protocol}://${host}/p/${id}`;

        return NextResponse.json({ id, url }, { status: 200 });

    } catch (e) {
        console.error(e);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
