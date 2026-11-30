import { useState } from 'react'
import { Check, Download, Eye, History, ShieldOff, SlidersHorizontal, X } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Button, Card, CardHeader, RadioGroup, Tabs, Toggle } from '../../components/ui/primitives'
import { ConfirmDialog, EmptyState, ScreenState, useToast } from '../../components/ui/feedback'
import { Timeline } from '../../components/ui/data'
import { ConsentBadges, VisibilityBadge } from '../../components/ui/domain'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import type { Player, Visibility } from '../../lib/types'

function Mark({ on }: { on: boolean }) {
  const { t } = useI18n()
  return on ? (
    <span className="inline-flex items-center gap-1 font-bold text-emerald-ink"><Check className="size-4" aria-hidden /><span className="sr-only">{t('مرئي', 'Visible')}</span></span>
  ) : (
    <span className="inline-flex items-center gap-1 text-ink-2"><X className="size-4" aria-hidden /><span className="sr-only">{t('غير مرئي', 'Hidden')}</span></span>
  )
}

function Matrix({ p }: { p: Player }) {
  const { t } = useI18n()
  const pub = p.consent.profile && p.visibility === 'public'
  const scouts = p.consent.profile && p.consent.scoutVisibility && p.visibility !== 'private'
  const rows: { label: string; pub: boolean; scouts: boolean; academy: boolean }[] = [
    { label: t('الاسم والصورة الرمزية', 'Name & avatar'), pub, scouts, academy: true },
    { label: t('المركز والإحصاءات', 'Position & stats'), pub, scouts, academy: true },
    { label: t('الملخصات المنشورة', 'Published highlights'), pub: pub && p.consent.publishing, scouts: scouts && p.consent.publishing, academy: true },
    { label: t('تقييمات المدرب التفصيلية', 'Detailed coach assessments'), pub: false, scouts: false, academy: true },
    { label: t('المدينة والأكاديمية', 'City & academy'), pub, scouts, academy: true },
    { label: t('بيانات الاتصال بالأسرة', 'Family contact details'), pub: false, scouts: false, academy: true },
  ]
  return (
    <div className="overflow-x-auto scrollbar-thin">
      <table className="w-full min-w-[440px] text-[13.5px]">
        <caption className="sr-only">{t('ما يراه كل طرف', 'What each audience sees')}</caption>
        <thead>
          <tr className="border-b border-line text-ink-2">
            <th scope="col" className="px-3 py-2 text-start text-[12px] font-bold">{t('البيانات', 'Data')}</th>
            <th scope="col" className="px-3 py-2 text-start text-[12px] font-bold">{t('الجمهور', 'Public')}</th>
            <th scope="col" className="px-3 py-2 text-start text-[12px] font-bold">{t('كشّاف موثّق', 'Verified scout')}</th>
            <th scope="col" className="px-3 py-2 text-start text-[12px] font-bold">{t('الأكاديمية', 'Academy')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-b border-line/70 last:border-0">
              <th scope="row" className="px-3 py-2.5 text-start font-semibold">{r.label}</th>
              <td className="px-3 py-2.5"><Mark on={r.pub} /></td>
              <td className="px-3 py-2.5"><Mark on={r.scouts} /></td>
              <td className="px-3 py-2.5"><Mark on={r.academy} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function GuardianPrivacyPage() {
  const { state, actions } = useStore()
  const { t, tl, d } = useI18n()
  const toast = useToast()
  const children = sel.myChildren(state)
  const [active, setActive] = useState(children[0]?.id ?? '')
  const [withdraw, setWithdraw] = useState(false)
  const p = children.find((c) => c.id === active) ?? children[0]
  const saved = () => toast({ title: t('تم تحديث الصلاحيات', 'Permissions updated'), body: t('سُجّل التغيير في سجل التدقيق.', 'The change was recorded in the audit log.'), tone: 'ok' })
  const history = p ? state.audit.filter((a) => a.category === 'consent' && a.target.en === p.name.en) : []

  return (
    <>
      <PageHeader title={t('الخصوصية والظهور', 'Privacy & visibility')} subtitle={t('تحكم بما يُعرض عن أبنائك ومن يمكنه رؤيته.', 'Control what is shown about your children and who can see it.')} crumbs={[{ label: t('الرئيسية', 'Home'), to: '/guardian' }, { label: t('الخصوصية', 'Privacy') }]} />
      <ScreenState requiredRoles={['guardian']}>
        {!p ? (
          <Card><EmptyState title={t('لا يوجد أبناء مرتبطون', 'No linked children')} /></Card>
        ) : (
          <>
            <Tabs label={t('اختر الابن', 'Choose child')} value={p.id} onChange={setActive} tabs={children.map((c) => ({ id: c.id, label: tl(c.name) }))} className="mb-6" />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
              <div className="space-y-6 min-w-0">
                <Card>
                  <CardHeader title={t('الموافقات', 'Consents')} icon={SlidersHorizontal} />
                  <div className="space-y-5 px-5 pb-5">
                    <Toggle
                      checked={p.consent.profile}
                      onChange={(v) => { actions.updatePrivacy(p.id, { consent: v ? { profile: true } : { profile: false, publishing: false, scoutVisibility: false }, visibility: v ? p.visibility : 'private' }); saved() }}
                      label={t('الملف الرياضي', 'Sports profile')}
                      description={t('السماح للأكاديمية بإنشاء وإدارة الملف الرياضي.', 'Allow the academy to create and manage the sports profile.')}
                    />
                    <Toggle
                      checked={p.consent.publishing}
                      disabled={!p.consent.profile}
                      onChange={(v) => { actions.updatePrivacy(p.id, { consent: { publishing: v } }); saved() }}
                      label={t('نشر الملخصات', 'Publishing highlights')}
                      description={t('نشر الملخصات المعتمدة على يوتيوب وموهبينو.', 'Publish approved highlights on YouTube and MOHIBINO.')}
                    />
                    <Toggle
                      checked={p.consent.scoutVisibility}
                      disabled={!p.consent.profile}
                      onChange={(v) => { actions.updatePrivacy(p.id, { consent: { scoutVisibility: v }, visibility: v ? (p.visibility === 'private' ? 'scouts' : p.visibility) : 'private' }); saved() }}
                      label={t('الظهور للكشافين الموثقين', 'Visible to verified scouts')}
                      description={t('الظهور في البحث. التواصل يمر عبر الأكاديمية وبموافقتك دائمًا.', 'Appear in search. Contact always goes through the academy with your approval.')}
                    />
                    <div className="flex flex-wrap gap-2 border-t border-line pt-4"><ConsentBadges player={p} /> <VisibilityBadge v={p.visibility} /></div>
                  </div>
                </Card>

                <Card>
                  <CardHeader title={t('مستوى الظهور', 'Visibility level')} icon={Eye} />
                  <div className="px-5 pb-5">
                    <RadioGroup<Visibility>
                      name={`vis-${p.id}`}
                      value={p.visibility}
                      onChange={(v) => {
                        if (v !== 'private' && !p.consent.profile) return toast({ title: t('فعّل الملف الرياضي أولًا', 'Enable the sports profile first'), tone: 'warn' })
                        actions.updatePrivacy(p.id, { visibility: v, consent: { scoutVisibility: v !== 'private' } })
                        saved()
                      }}
                      options={[
                        { value: 'public', label: t('عام', 'Public'), description: t('يظهر لأي زائر لموقع موهبينو', 'Visible to any MOHIBINO visitor') },
                        { value: 'scouts', label: t('الكشافون الموثقون فقط', 'Verified scouts only'), description: t('موصى به للقُصّر', 'Recommended for minors') },
                        { value: 'private', label: t('خاص', 'Private'), description: t('الأكاديمية والأسرة فقط', 'Academy and family only') },
                      ]}
                    />
                  </div>
                </Card>

                <Card>
                  <CardHeader title={t('ما يراه كل طرف', 'What each audience sees')} subtitle={t('يتحدث تلقائيًا مع إعداداتك', 'Updates automatically with your settings')} />
                  <div className="px-2 pb-4"><Matrix p={p} /></div>
                </Card>
              </div>

              <aside className="space-y-4">
                <Card className="p-5" as="div">
                  <div className="flex items-center gap-3">
                    <Avatar name={p.name.en} hue={p.hue} size={44} />
                    <div>
                      <p className="text-[15px] font-extrabold">{tl(p.name)}</p>
                      <p className="text-[12.5px] text-ink-2">{p.consent.updatedAt ? `${t('آخر تحديث', 'Last updated')} ${d(p.consent.updatedAt)}` : t('لم تُمنح موافقة بعد', 'No consent given yet')}</p>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-2">
                    <Button variant="secondary" icon={Download} onClick={() => toast({ title: t('تم تجهيز ملف البيانات (محاكاة)', 'Data export prepared (simulated)'), body: t('في الإنتاج يُرسل رابط آمن عبر التطبيق.', 'In production a secure link is sent in-app.'), tone: 'info' })}>
                      {t('تنزيل بيانات ابني', 'Download my child’s data')}
                    </Button>
                    <Button variant="danger" icon={ShieldOff} onClick={() => setWithdraw(true)}>{t('سحب كل الموافقات', 'Withdraw all consent')}</Button>
                  </div>
                </Card>
                <Card>
                  <CardHeader title={t('سجل الموافقات', 'Consent history')} icon={History} />
                  <div className="px-5 pb-5">
                    {history.length === 0 ? (
                      <p className="text-[13px] text-ink-2">{t('لا يوجد سجل بعد.', 'No history yet.')}</p>
                    ) : (
                      <Timeline items={history.map((a) => ({ id: a.id, title: tl(a.action), meta: `${tl(a.actor)} · ${d(a.at)}`, tone: 'ok' }))} />
                    )}
                  </div>
                </Card>
              </aside>
            </div>
            <ConfirmDialog
              open={withdraw}
              onClose={() => setWithdraw(false)}
              onConfirm={() => {
                actions.updatePrivacy(p.id, { visibility: 'private', consent: { profile: false, publishing: false, scoutVisibility: false } })
                toast({ title: t('تم سحب كل الموافقات', 'All consent withdrawn'), body: t('سيُخفى الملف وتُزال الملخصات (محاكاة).', 'The profile will be hidden and highlights removed (simulated).'), tone: 'warn' })
              }}
              title={t('سحب كل الموافقات؟', 'Withdraw all consent?')}
              body={t(`سيُخفى ملف ${p.name.ar} عن الجميع، ولن تُنشر أي ملخصات جديدة، وستُبلَّغ الأكاديمية.`, `${p.name.en}'s profile will be hidden from everyone, no new highlights will be published, and the academy will be notified.`)}
              confirmLabel={t('سحب الموافقات', 'Withdraw consent')}
              tone="danger"
            />
          </>
        )}
      </ScreenState>
    </>
  )
}
