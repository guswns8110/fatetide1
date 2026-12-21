'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Check, ChevronDown, Globe } from 'lucide-react';

interface LanguageOption {
  code: string;
  shortLabel: string;
  nativeLabel: string;
}

const LANGUAGES: LanguageOption[] = [
  { code: 'en', shortLabel: 'EN', nativeLabel: 'English' },
  { code: 'ko', shortLabel: 'KO', nativeLabel: '한국어' },
  { code: 'ja', shortLabel: 'JA', nativeLabel: '日本語' },
  { code: 'zh-CN', shortLabel: 'ZH', nativeLabel: '简体中文' },
  { code: 'zh-TW', shortLabel: 'TW', nativeLabel: '繁體中文' },
  { code: 'es', shortLabel: 'ES', nativeLabel: 'Español' },
  { code: 'pt', shortLabel: 'PT', nativeLabel: 'Português' },
  { code: 'fr', shortLabel: 'FR', nativeLabel: 'Français' },
  { code: 'de', shortLabel: 'DE', nativeLabel: 'Deutsch' },
  { code: 'vi', shortLabel: 'VI', nativeLabel: 'Tiếng Việt' },
  { code: 'id', shortLabel: 'ID', nativeLabel: 'Bahasa Indonesia' },
  { code: 'th', shortLabel: 'TH', nativeLabel: 'ไทย' },
];

const INCLUDED_CODES = LANGUAGES.filter((l) => l.code !== 'en')
  .map((l) => l.code)
  .join(',');

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: {
      translate?: {
        TranslateElement?: new (
          options: {
            pageLanguage: string;
            includedLanguages: string;
            autoDisplay: boolean;
          },
          elementId: string
        ) => unknown;
      };
    };
  }
}

function readActiveLanguageFromCookie(): string {
  if (typeof document === 'undefined') return 'en';
  const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
  if (!match?.[1]) return 'en';
  const decoded = decodeURIComponent(match[1]);
  const parts = decoded.split('/').filter(Boolean);
  const target = parts[parts.length - 1];
  if (target && LANGUAGES.some((l) => l.code === target)) {
    return target;
  }
  return 'en';
}

function getDomainVariants(): string[] {
  const host = window.location.hostname;
  if (!host || host === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    return [];
  }
  const domains = [host, `.${host}`];
  const segments = host.split('.');
  if (segments.length > 2) {
    domains.push(`.${segments.slice(-2).join('.')}`);
  }
  return Array.from(new Set(domains));
}

function writeGoogTransCookie(targetCode: string): void {
  const value = `/en/${targetCode}`;
  const base = `googtrans=${value}; path=/; max-age=2592000; SameSite=Lax`;
  document.cookie = base;
  for (const domain of getDomainVariants()) {
    document.cookie = `${base}; domain=${domain}`;
  }
}

function clearGoogTransCookie(): void {
  const expired = 'googtrans=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; SameSite=Lax';
  document.cookie = expired;
  for (const domain of getDomainVariants()) {
    document.cookie = `${expired}; domain=${domain}`;
  }
}

export function LanguageSwitcher() {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');
  const [activeCode, setActiveCode] = useState<string>('en');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isAdmin) return;
    const current = readActiveLanguageFromCookie();
    setActiveCode(current);

    if (current === 'en') {
      return;
    }

    // Lazy-load Google Translate script only when a non-English language is active
    const scriptId = 'ft-google-translate-script';
    window.googleTranslateElementInit = () => {
      if (!window.google?.translate?.TranslateElement) return;
      const mount = document.getElementById('google_translate_element');
      if (!mount || mount.childElementCount > 0) return;
      new window.google.translate.TranslateElement(
        {
          pageLanguage: 'en',
          includedLanguages: INCLUDED_CODES,
          autoDisplay: false,
        },
        'google_translate_element'
      );
    };

    if (document.getElementById(scriptId)) {
      window.googleTranslateElementInit();
      return;
    }

    const script = document.createElement('script');
    script.id = scriptId;
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    document.body.appendChild(script);
  }, [isAdmin]);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (isAdmin) return null;

  const active = LANGUAGES.find((l) => l.code === activeCode) ?? LANGUAGES[0];

  function handleSelect(code: string) {
    setOpen(false);
    if (code === activeCode) return;

    if (code === 'en') {
      clearGoogTransCookie();
    } else {
      writeGoogTransCookie(code);
    }
    window.location.reload();
  }

  return (
    <div ref={containerRef} className="notranslate relative shrink-0">
      <div id="google_translate_element" className="hidden" aria-hidden="true" />

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label="Translate page"
        className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border border-pulse-cyan/70 bg-gradient-to-r from-pulse-emerald/25 to-pulse-cyan/25 px-3.5 py-1.5 text-xs font-bold text-white shadow-[0_0_16px_rgba(6,182,212,0.28)] hover:border-pulse-emerald hover:from-pulse-emerald/35 hover:to-pulse-cyan/35 transition-all"
      >
        <Globe className="h-3.5 w-3.5 text-pulse-emerald shrink-0" />
        {active.code === 'en' ? (
          <>
            <span className="hidden sm:inline">Translate · EN</span>
            <span className="sm:hidden">EN</span>
          </>
        ) : (
          <span>{active.nativeLabel}</span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 text-pulse-cyan transition-transform shrink-0 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Select language"
          className="absolute right-0 mt-2 w-48 max-h-80 overflow-y-auto rounded-xl border border-slate-700/90 bg-obsidian-900/95 p-1.5 shadow-2xl backdrop-blur-md z-50"
        >
          {LANGUAGES.map((lang) => {
            const selected = lang.code === activeCode;
            return (
              <li key={lang.code} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => handleSelect(lang.code)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                    selected
                      ? 'bg-pulse-emerald/15 font-bold text-pulse-emerald'
                      : 'text-slate-200 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="w-6 font-mono text-[10px] font-bold text-slate-400 shrink-0">
                      {lang.shortLabel}
                    </span>
                    <span className="truncate">{lang.nativeLabel}</span>
                  </span>
                  {selected && <Check className="h-3.5 w-3.5 shrink-0 text-pulse-emerald" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
