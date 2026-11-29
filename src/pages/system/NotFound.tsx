import { Compass } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { EmptyState } from '../../components/ui/feedback'
import { LinkButton } from '../../components/ui/primitives'

export default function NotFound() {
  const { t } = useI18n()
  return (
    <div className="mx-auto max-w-xl py-10">
      <h1 className="sr-only">{t('الصفحة غير موجودة', 'Page not found')}</h1>
      <EmptyState
        icon={Compass}
        title={t('لم نجد هذه الصفحة', 'We couldn’t find this page')}
        body={t('ربما تغيّر الرابط. استخدم خريطة الرحلات للوصول إلى أي شاشة في النموذج.', 'The link may have changed. Use the journey map to reach any screen in the prototype.')}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <LinkButton to="/">{t('الصفحة الرئيسية', 'Home')}</LinkButton>
            <LinkButton to="/journeys" variant="secondary">{t('خريطة الرحلات', 'Journey map')}</LinkButton>
          </div>
        }
      />
    </div>
  )
}
