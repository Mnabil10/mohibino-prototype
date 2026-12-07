import { Compass, Map } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { LinkButton } from '../../components/ui/primitives'
import { PitchMarkings } from '../../components/signature/core'

/** 404 — the tunnel without a way out, with two clear exits. */
export default function NotFound() {
  const { t } = useI18n()
  return (
    <div className="mx-auto max-w-xl py-10">
      <section data-theme="night" className="relative isolate overflow-hidden rounded-[28px] border border-line tunnel-bg px-6 py-14 text-center text-white">
        <div className="spotlight-cone" aria-hidden />
        <PitchMarkings />
        <span className="relative mx-auto grid size-16 place-items-center rounded-2xl border border-white/15 bg-white/[0.06]"><Compass className="size-8 text-white/80" aria-hidden /></span>
        <p className="relative mt-5 font-en text-[44px] font-black leading-none text-white/20" aria-hidden>404</p>
        <h1 className="display relative mt-2 text-[26px] font-black">{t('هذا الممر لا يؤدي إلى الملعب', 'This tunnel doesn’t lead to the pitch')}</h1>
        <p className="relative mx-auto mt-2 max-w-sm text-[14px] text-white/70">{t('ربما تغيّر الرابط. عُد إلى الصفحة الرئيسية أو استخدم خريطة الرحلات للوصول إلى أي شاشة.', 'The link may have changed. Head home, or use the journey map to reach any screen.')}</p>
        <div className="relative mt-6 flex flex-wrap justify-center gap-2">
          <LinkButton to="/">{t('الصفحة الرئيسية', 'Home')}</LinkButton>
          <LinkButton to="/journeys" variant="outline-light" icon={Map}>{t('خريطة الرحلات', 'Journey map')}</LinkButton>
        </div>
      </section>
    </div>
  )
}
