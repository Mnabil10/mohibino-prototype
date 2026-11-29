import { useState } from 'react'
import { BellOff, CheckCheck } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { ROLES } from '../../lib/roles'
import { PageHeader } from '../../components/layout/shell'
import { Button, Card, Tabs } from '../../components/ui/primitives'
import { EmptyState, ScreenState, useToast } from '../../components/ui/feedback'
import { NotificationItem } from '../../components/ui/domain'

export default function Notifications() {
  const { state, actions } = useStore()
  const { t, tl } = useI18n()
  const toast = useToast()
  const [tab, setTab] = useState<'all' | 'unread'>('all')
  const mine = sel.myNotifications(state)
  const list = tab === 'unread' ? mine.filter((n) => !n.read) : mine
  const empty = <EmptyState icon={BellOff} title={t('لا توجد إشعارات', 'No notifications')} body={t('ستظهر هنا التنبيهات الخاصة بدورك.', 'Alerts for your role will appear here.')} />
  return (
    <>
      <PageHeader
        title={t('الإشعارات', 'Notifications')}
        subtitle={`${t('إشعارات دور', 'Notifications for')} ${tl(ROLES[state.role].label)} — ${tl(ROLES[state.role].persona)}`}
        crumbs={[{ label: tl(ROLES[state.role].label), to: ROLES[state.role].home }, { label: t('الإشعارات', 'Notifications') }]}
        actions={
          <Button variant="secondary" icon={CheckCheck} disabled={!mine.some((n) => !n.read)} onClick={() => { actions.markAllRead(); toast({ title: t('تم تعليم الكل كمقروء', 'All marked as read') }) }}>
            {t('تعليم الكل كمقروء', 'Mark all as read')}
          </Button>
        }
      />
      <ScreenState empty={empty}>
        <Card className="mx-auto max-w-3xl overflow-hidden">
          <Tabs label={t('تصفية الإشعارات', 'Filter notifications')} className="px-3" value={tab} onChange={setTab} tabs={[{ id: 'all', label: t('الكل', 'All'), count: mine.length }, { id: 'unread', label: t('غير مقروء', 'Unread'), count: mine.filter((n) => !n.read).length }]} />
          {list.length === 0 ? empty : (
            <ul className="divide-y divide-line p-2">
              {list.map((n) => (
                <li key={n.id}><NotificationItem n={n} onOpen={() => actions.markRead(n.id)} /></li>
              ))}
            </ul>
          )}
        </Card>
      </ScreenState>
    </>
  )
}
