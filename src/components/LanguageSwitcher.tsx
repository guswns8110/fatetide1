'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Check, ChevronDown, ChevronUp, Globe } from 'lucide-react';

interface LanguageOption {
  code: string;
  shortLabel: string;
  nativeLabel: string;
}

interface LanguageSwitcherProps {
  variant?: 'header' | 'floating';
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

export function LanguageSwitcher({ variant = 'header' }: LanguageSwitcherProps) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');
  const isFloating = variant === 'floating';
  const [activeCode, setActiveCode] = useState<string>('en');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isAdmin) return;
    const current = readActiveLanguageFromCookie();
    setActiveCode(current);

    // Mount and initialize Google Translate only once via header instance
    if (isFloating || current === 'en') {
      return;
    }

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
  }, [isAdmin, isFloating]);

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

  const wrapperClass = isFloating
    ? 'notranslate fixed bottom-5 right-5 z-50'
    : 'notranslate relative shrink-0';

  const buttonClass = isFloating
    ? 'inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-full bg-gradient-to-r from-pulse-emerald to-pulse-cyan px-4 py-2.5 text-xs sm:text-sm font-extrabold text-obsidian-950 shadow-[0_8px_28px_rgba(16,185,129,0.45)] ring-2 ring-white/30 hover:scale-105 hover:brightness-110 transition-all'
    : 'inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full bg-gradient-to-r from-pulse-emerald to-pulse-cyan px-3.5 py-1.5 text-xs font-extrabold text-obsidian-950 shadow-lg shadow-pulse-emerald/30 hover:brightness-110 transition-all';

  const menuClass = isFloating
    ? 'absolute right-0 bottom-full mb-2.5 w-48 max-h-80 overflow-y-auto rounded-xl border border-slate-700/90 bg-obsidian-900/95 p-1.5 shadow-2xl backdrop-blur-md z-50'
    : 'absolute right-0 mt-2 w-48 max-h-80 overflow-y-auto rounded-xl border border-slate-700/90 bg-obsidian-900/95 p-1.5 shadow-2xl backdrop-blur-md z-50';

  return (
    <div ref={containerRef} className={wrapperClass}>
      {!isFloating && (
        <div id="google_translate_element" className="hidden" aria-hidden="true" />
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label="Translate page"
        className={buttonClass}
      >
        <Globe className={isFloating ? 'h-4 w-4 text-obsidian-950 shrink-0' : 'h-3.5 w-3.5 text-obsidian-950 shrink-0'} />
        {active.code === 'en' ? (
          <>
            <span className={isFloating ? 'inline' : 'hidden sm:inline'}>Translate · EN</span>
            {!isFloating && <span className="sm:hidden">EN</span>}
          </>
        ) : (
          <span>{active.nativeLabel}</span>
        )}
        {isFloating ? (
          <ChevronUp
            className={`h-4 w-4 text-obsidian-950 transition-transform shrink-0 ${open ? 'rotate-180' : ''}`}
          />
        ) : (
          <ChevronDown
            className={`h-3.5 w-3.5 text-obsidian-950 transition-transform shrink-0 ${open ? 'rotate-180' : ''}`}
          />
        )}
      </button>

      {open && (
        <ul role="listbox" aria-label="Select language" className={menuClass}>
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
