import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PageWrapper } from '../components/layout/PageWrapper';

// The host serves index.html for every path (SPA fallback), so this is a soft 404.
// noindex keeps search engines from indexing unknown URLs.
export function NotFoundPage() {
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  return (
    <PageWrapper className="flex items-center justify-center px-6">
      <div className="max-w-md text-center py-24">
        <h1 className="font-comfortaa text-3xl font-bold text-[#3a5c42]">Page not found</h1>
        <p className="mt-3 font-comfortaa text-ink-muted">We could not find that page. It may have moved.</p>
        <Link to="/" className="mt-6 inline-flex items-center min-h-11 font-comfortaa underline underline-offset-2 text-green-deep">
          Back to home
        </Link>
      </div>
    </PageWrapper>
  );
}
