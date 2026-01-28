'use client';
import { useState } from 'react';
import Link from 'next/link';

export default function Home() {
  const [content, setContent] = useState('');
  const [ttl, setTtl] = useState<string>('');
  const [maxViews, setMaxViews] = useState<string>('');
  const [createdUrl, setCreatedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setCreatedUrl(null);

    try {
      const payload: any = { content };
      if (ttl && ttl.trim() !== '') {
        const val = parseInt(ttl, 10);
        if (!isNaN(val)) payload.ttl_seconds = val;
      }
      if (maxViews && maxViews.trim() !== '') {
        const val = parseInt(maxViews, 10);
        if (!isNaN(val)) payload.max_views = val;
      }

      const res = await fetch('/api/pastes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create paste');
      }

      setCreatedUrl(data.url);
      // Don't clear content immediately in case they want to edit/repost?
      // But usually clear is better.
      setContent('');
      setTtl('');
      setMaxViews('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="home-container">
      <header className="hero">
        <h1>Pastebin Lite</h1>
        <p>Share code and text securely with ephemeral links.</p>
      </header>

      <main className="form-card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="content">Content</label>
            <textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste your text here..."
              required
              className="input-textarea"
              rows={8}
            />
          </div>

          <div className="settings-grid">
            <div className="form-group">
              <label htmlFor="ttl">Expiration (Seconds)</label>
              <input
                type="number"
                id="ttl"
                value={ttl}
                onChange={(e) => setTtl(e.target.value)}
                placeholder="Optional (e.g., 60)"
                min="1"
                className="input-field"
              />
            </div>

            <div className="form-group">
              <label htmlFor="maxViews">Max Views</label>
              <input
                type="number"
                id="maxViews"
                value={maxViews}
                onChange={(e) => setMaxViews(e.target.value)}
                placeholder="Optional (e.g., 5)"
                min="1"
                className="input-field"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Creating...' : 'Create Paste'}
          </button>
        </form>

        {error && <div className="error-message">{error}</div>}

        {createdUrl && (
          <div className="success-message">
            <h3>Paste Created!</h3>
            <div className="url-box">
              <input type="text" value={createdUrl} readOnly />
              <button
                onClick={() => navigator.clipboard.writeText(createdUrl)}
                className="btn-copy"
              >
                Copy
              </button>
            </div>
            <Link href={createdUrl} className="btn-link">View Paste</Link>
          </div>
        )}
      </main>
    </div>
  );
}
