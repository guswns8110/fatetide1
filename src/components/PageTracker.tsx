'use client';

import { Suspense, useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

const INTERNAL_HOSTS = new Set(['fatetide.fun', 'fatetide1.vercel.app', 'localhost', '127.0.0.1']);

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

function isAutomatedBrowser(): boolean {
  try {
    const nav = window.navigator as Navigator & { webdriver?: boolean };
    if (nav.webdriver === true) return true;
    if (Array.isArray(nav.languages) && nav.languages.length === 0) return true;
    if (window.outerWidth === 0 && window.outerHeight === 0) return true;
    if (window.screen && (window.screen.width === 0 || window.screen.height === 0)) return true;
    const w = window as unknown as Record<string, unknown>;
    if (
      '__playwright' in w ||
      '__pw_manual' in w ||
      '_phantom' in w ||
      'callPhantom' in w ||
      '__nightmare' in w ||
      'domAutomation' in w ||
      'domAutomationController' in w
    ) {
      return true;
    }
    if (window.localStorage.getItem('ft_admin') === '1') return true;
  } catch {
    // Ignore storage access restrictions
  }
  return false;
}

function hasExternalReferrer(): boolean {
  try {
    const ref = document.referrer || '';
    if (!ref) return false;
    const host = new URL(ref).hostname.toLowerCase().replace(/^www\./, '');
    return Boolean(host) && !INTERNAL_HOSTS.has(host);
  } catch {
    return false;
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
    if (isAutomatedBrowser()) return;

    const cleanTitle = document.title.replace(/\s*\|\s*FateTide\s*$/i, '').trim() || pathname;
    if (/^404\b|this page could not be found/i.test(cleanTitle)) return;

    const trackKey = searchStr ? `${pathname}?${searchStr}` : pathname;
    if (lastTrackedRef.current === trackKey) return;

    let disposed = false;
    let sent = false;
    let visibleAt = document.visibilityState === 'visible' ? Date.now() : 0;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let pointerMoves = 0;
    let lastX = -1;
    let lastY = -1;

    const navCount = (() => {
      try {
        return Number(window.sessionStorage.getItem('ft_nav_count') || '0') || 0;
      } catch {
        return 0;
      }
    })();
    const isInternalFollowup = navCount > 0;
    const externalRef = hasExternalReferrer();

    const cleanup = () => {
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      window.removeEventListener('scroll', onStrongInteract);
      window.removeEventListener('wheel', onStrongInteract);
      window.removeEventListener('pointerdown', onStrongInteract);
      window.removeEventListener('touchstart', onStrongInteract);
      window.removeEventListener('keydown', onStrongInteract);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };

    const sendTrack = (interacted: boolean) => {
      if (disposed || sent) return;
      if (document.visibilityState !== 'visible') return;
      if (isAutomatedBrowser()) {
        cleanup();
        return;
      }
      sent = true;
      lastTrackedRef.current = trackKey;
      cleanup();

      const visitor = getOrCreateId(window.localStorage, 'ft_vid');
      const session = getOrCreateId(window.sessionStorage, 'ft_sid');
      const dwellMs = visibleAt ? Math.max(0, Date.now() - visibleAt) : 0;
      const isEntry = !isInternalFollowup && session.isNew;

      try {
        window.sessionStorage.setItem('ft_nav_count', String(navCount + 1));
      } catch {
        // Ignore sessionStorage error
      }

      const payload = JSON.stringify({
        path: pathname,
        search: searchStr ? `?${searchStr}` : '',
        title: cleanTitle,
        referrer: isInternalFollowup ? '' : document.referrer || '',
        visitorId: visitor.id,
        sessionId: session.id,
        isNewVisitor: visitor.isNew,
        isEntry,
        interacted,
        dwellMs,
        hasFocus: typeof document.hasFocus === 'function' ? document.hasFocus() : true,
      });

      try {
        if (typeof navigator.sendBeacon === 'function') {
          const ok = navigator.sendBeacon(
            '/api/track',
            new Blob([payload], { type: 'application/json' })
          );
          if (ok) return;
        }
        void fetch('/api/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
        });
      } catch {
        // Never disturb browsing experience on analytics error
      }
    };

    const onStrongInteract = (e: Event) => {
      if (!e.isTrusted) return;
      if (document.visibilityState !== 'visible') return;
      sendTrack(true);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!e.isTrusted) return;
      if (document.visibilityState !== 'visible') return;
      const dist = lastX < 0 ? 999 : Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY);
      if (dist < 8) return;
      lastX = e.clientX;
      lastY = e.clientY;
      pointerMoves += 1;
      if (pointerMoves >= 2) {
        sendTrack(true);
      }
    };

    const armPassiveFallback = () => {
      if (fallbackTimer || sent || disposed) return;
      if (document.visibilityState !== 'visible') return;
      if (!visibleAt) visibleAt = Date.now();
      // 외부 검색·소셜 유입 또는 사이트 내부 2페이지 이상 이동만 비조작 체류(2.5초) 허용.
      // 유입 경로 없는 직접 진입(1페이지)은 실제 사람 조작(스크롤·포인터·터치·키 입력)이 있을 때만 기록해
      // 일반 Chrome으로 위장한 헤드리스 크롤러·스크래퍼를 차단한다.
      if (externalRef || isInternalFollowup) {
        fallbackTimer = setTimeout(() => sendTrack(false), 2500);
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (!visibleAt) visibleAt = Date.now();
        armPassiveFallback();
      } else if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
    };

    window.addEventListener('scroll', onStrongInteract, { passive: true });
    window.addEventListener('wheel', onStrongInteract, { passive: true });
    window.addEventListener('pointerdown', onStrongInteract, { passive: true });
    window.addEventListener('touchstart', onStrongInteract, { passive: true });
    window.addEventListener('keydown', onStrongInteract, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (document.visibilityState === 'visible') {
      armPassiveFallback();
    }

    return () => {
      disposed = true;
      cleanup();
    };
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
