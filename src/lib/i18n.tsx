import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Lang = 'ar' | 'en'
/** A bilingual string. Arabic is the source language. */
export type L = { ar: string; en: string }

const LANG_KEY = 'mohibino.lang'

type I18nValue = {
  lang: Lang
  dir: 'rtl' | 'ltr'
  setLang: (l: Lang) => void
  toggleLang: () => void
  /** Inline bilingual text: t('نص', 'Text') */
  t: (ar: string, en: string) => string
  /** Resolve a bilingual object from mock data */
  tl: (l: L | undefined) => string
  /** Locale-aware number */
  n: (v: number, opts?: Intl.NumberFormatOptions) => string
  /** Locale-aware date (ISO input) */
  d: (iso: string, opts?: Intl.DateTimeFormatOptions) => string
}

const I18nContext = createContext<I18nValue | null>(null)

function readLang(): Lang {
  try {
    const v = localStorage.getItem(LANG_KEY)
    return v === 'en' ? 'en' : 'ar'
  } catch {
    return 'ar'
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang)

  useEffect(() => {
    const html = document.documentElement
    html.lang = lang
    html.dir = lang === 'ar' ? 'rtl' : 'ltr'
    try {
      localStorage.setItem(LANG_KEY, lang)
    } catch {
      /* storage unavailable */
    }
  }, [lang])

  // Keep the device-preview iframe and the parent window in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LANG_KEY && (e.newValue === 'ar' || e.newValue === 'en')) setLangState(e.newValue)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const setLang = useCallback((l: Lang) => setLangState(l), [])
  const toggleLang = useCallback(() => setLangState((l) => (l === 'ar' ? 'en' : 'ar')), [])

  const value = useMemo<I18nValue>(() => {
  // Arabic UI uses Latin digits (common in Egyptian and GCC digital products) for legibility of stats.
    const locale = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB'
    return {
      lang,
      dir: lang === 'ar' ? 'rtl' : 'ltr',
      setLang,
      toggleLang,
      t: (ar, en) => (lang === 'ar' ? ar : en),
      tl: (l) => (l ? l[lang] : ''),
      n: (v, opts) => new Intl.NumberFormat(locale, opts).format(v),
      d: (iso, opts) =>
        new Intl.DateTimeFormat(locale, opts ?? { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso)),
    }
  }, [lang, setLang, toggleLang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider')
  return ctx
}

/** Small helper to build bilingual objects in mock data. */
export const l = (ar: string, en: string): L => ({ ar, en })
