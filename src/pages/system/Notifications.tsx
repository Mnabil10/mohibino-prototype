import { useState } from 'react'
import { BellOff, BellRing, CheckCheck, Inbox } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { ROLES } from '../../lib/roles'
import { Button, TabPanel, Tabs } from '../../components/ui/primitives'
import { useToast } from '../../components/ui/feedback'
import { NotificationItem } from '../../components/ui/domain'
import { SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'

/** Notification centre — prioritised by required action, not by time alone. */
export default function Notifications() {
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
  const toast = useToast()
  const status = useSigStatus()
  const [tab, setTab] = useState<'all' | 'unread'>('all')
  const role = ROLES[state.role]
  const mine = sel.myNotifications(state)
  const visible = tab === 'unread' ? mine.filter((x) => !x.read) : mine
  const needsAction = visible.filter((x) => !x.read && x.tone === 'warn')
  const updates = visible.filter((x) => !needsAction.includes(x))
  const unread = mine.filter((x) => !x.read).length
  const empty = { icon: BellOff, title: t('لا شيء ينتظرك', 'Nothing is waiting for you'), body: t('ستظهر هنا القرارات المطلوبة منك أولًا، ثم آخر المستجدات الخاصة بدورك.', 'Decisions that need you appear here first, followed by the latest updates for your role.') }

  return (
    <StageGate requiredRoles={[state.role]}>
      <div className="mx-auto max-w-3xl space-y-6" data-role={state.role}>
        <SpotlightHero
          compact
          status={status}
          eyebrow={`${tl(role.label)} · ${tl(role.persona)}`}
          title={t('الإشعارات', 'Notifications')}
          subtitle={t('مرتبة حسب ما يحتاج قرارك، ثم ما يهمك معرفته.', 'Ordered by what needs your decision, then what is good to know.')}
          stats={[
            { label: t('تحتاج قرارك', 'Need your action'), value: n(mine.filter((x) => !x.read && x.tone === 'warn').length), hint: t('ابدأ بها', 'Start here') },
            { label: t('غير مقروءة', 'Unread'), value: n(unread), hint: t('من كل الإشعارات', 'of all notifications') },
          ]}
          actions={
            <Button variant="outline-light" size="sm" icon={CheckCheck} disabled={!unread} onClick={() => { actions.markAllRead(); toast({ title: t('تم تعليم الكل كمقروء', 'All marked as read') }) }}>
              {t('تعليم الكل كمقروء', 'Mark all as read')}
            </Button>
          }
        />
        <Tabs idBase="notifications" label={t('تصفية الإشعارات', 'Filter notifications')} value={tab} onChange={setTab} tabs={[{ id: 'all', label: t('الكل', 'All'), count: mine.length }, { id: 'unread', label: t('غير مقروء', 'Unread'), count: unread }]} />
        <TabPanel idBase="notifications" tabId={tab}>
        <SigFrame status={status === 'ready' && visible.length === 0 ? 'empty' : status} empty={empty}>
          <div className="space-y-6">
            {needsAction.length > 0 && (
              <StageSection id="n-action" kicker={t('أولوية', 'Priority')} title={<span className="inline-flex items-center gap-2"><BellRing className="size-5 text-warning-ink" aria-hidden />{t('يحتاج قرارك', 'Needs your action')}</span>} meaning={t('قرارات لا تتقدم الرحلة بدونها.', 'Decisions the journey cannot move past without you.')}>
                <ul className="divide-y divide-line">
                  {needsAction.map((x) => <li key={x.id}><NotificationItem n={x} onOpen={() => actions.markRead(x.id)} /></li>)}
                </ul>
              </StageSection>
            )}
            <StageSection id="n-updates" kicker={t('للعلم', 'For your information')} title={<span className="inline-flex items-center gap-2"><Inbox className="size-5 text-ink-2" aria-hidden />{t('آخر المستجدات', 'Latest updates')}</span>}>
              {updates.length === 0 ? (
                <p className="text-[13px] text-ink-2">{t('لا مستجدات أخرى الآن.', 'No other updates right now.')}</p>
              ) : (
                <ul className="divide-y divide-line">
                  {updates.map((x) => <li key={x.id}><NotificationItem n={x} onOpen={() => actions.markRead(x.id)} /></li>)}
                </ul>
              )}
            </StageSection>
          </div>
        </SigFrame>
        </TabPanel>
      </div>
    </StageGate>
  )
}
