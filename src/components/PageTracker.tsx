'use client';

import { Suspense, useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

function getOrCreateId(storage: Storage, key: string): { id: string; isNew: boolean } {
  try {
    const existing = storage.getItem(key);
    if (existing) return { id: existing, isNew: false };
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    storage.setItem(key, created);
    return { id: created, isNew: true };
  } catch {
    return { id: 'anon', isNew: false };
  }
}

function PageTrackerInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchStr = searchParams.toString();
  const lastTrackedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname) return;
    if (pathname.startsWith('/admin') || pathname.startsWith('/api')) return;
    if (document.querySelector('[data-not-found="true"]')) return;

    const cleanTitle = document.title.replace(/\s*\|\s*FateTide\s*$/i, '').trim() || pathname;
    if (/^404\b|this page could not be found/i.test(cleanTitle)) return;

    const trackKey = searchStr ? `${pathname}?${searchStr}` : pathname;
    if (lastTrackedRef.current === trackKey) return;
    lastTrackedRef.current = trackKey;

    const visitor = getOrCreateId(window.localStorage, 'ft_vid');
    const session = getOrCreateId(window.sessionStorage, 'ft_sid');

    const payload = JSON.stringify({
      path: pathname,
      search: searchStr ? `?${searchStr}` : '',
      title: cleanTitle,
      referrer: document.referrer || '',
      visitorId: visitor.id,
      sessionId: session.id,
      isNewVisitor: visitor.isNew,
      isEntry: session.isNew,
    });

    try {
      void fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      });
    } catch {
      // Never disturb browsing experience on analytics error
    }
  }, [pathname, searchStr]);

  return null;
}

export function PageTracker() {
  return (
    <Suspense fallback={null}>
      <PageTrackerInner />
    </Suspense>
  );
}
