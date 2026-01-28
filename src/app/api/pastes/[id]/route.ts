import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/repository';
import { getDeterministicNow } from '@/lib/utils';
import { GetPasteResponse } from '@/lib/types';

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const resolvedParams = await params;
        const id = resolvedParams.id;

        if (!id) return NextResponse.json({ error: 'Missing ID' }, { status: 400 });

        const repo = getRepository();
        const now = await getDeterministicNow();
        const paste = await repo.get(id, now);

        if (!paste) {
            return NextResponse.json({ error: 'Paste not found or expired' }, { status: 404 });
        }

        const response: GetPasteResponse = {
            content: paste.content,
            remaining_views: paste.remaining_views,
            expires_at: paste.expires_at ? new Date(paste.expires_at).toISOString() : null,
        };

        return NextResponse.json(response, { status: 200 });
    } catch (e) {
        console.error(e);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
