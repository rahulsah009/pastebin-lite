import { notFound } from 'next/navigation';
import { getRepository } from '@/lib/repository';
import { getDeterministicNow } from '@/lib/utils';
import Link from 'next/link';

export default async function ViewPastePage({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = await params;
    const id = resolvedParams.id;
    const now = await getDeterministicNow();
    const repo = getRepository();
    const paste = await repo.get(id, now);

    if (!paste) {
        notFound();
    }

    return (
        <div className="view-container">
            <header className="view-header">
                <Link href="/" className="back-link">
                    &larr; Create New
                </Link>
                <div className="meta-info">
                    {paste.expires_at && (
                        <span className="badge">
                            Expires: {new Date(paste.expires_at).toLocaleString()}
                        </span>
                    )}
                    {paste.remaining_views !== null && (
                        <span className="badge">
                            Remaining Views: {paste.remaining_views}
                        </span>
                    )}
                </div>
            </header>

            <main className="paste-content-wrapper">
                <h1 className="sr-only">Paste Content</h1>
                <pre className="code-block">
                    <code>{paste.content}</code>
                </pre>
            </main>
        </div>
    );
}
