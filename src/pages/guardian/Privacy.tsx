import { useState } from 'react'
import { Check, Download, Eye, History, Minus, ShieldCheck, ShieldOff, SlidersHorizontal, X } from 'lucide-react'
import { Breadcrumbs } from '../../components/layout/shell'
import { Avatar, Button, RadioGroup, Tabs, Toggle } from '../../components/ui/primitives'
import { ConfirmDialog, useToast } from '../../components/ui/feedback'
import { Timeline } from '../../components/ui/data'
import { ConsentBadges, VisibilityBadge } from '../../components/ui/domain'
import { SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { TODAY } from '../../lib/seed'
import { downloadChildData } from '../../lib/exportData'
import { AdulthoodCard, ConsentRenewalCard, ShareSection, TransferSection, ViewLog } from '../../components/signature/familyControl'
import { useShowLater } from '../../lib/mvp'
import type { Player, Visibility } from '../../lib/types'

type Access = 'full' | 'teaser' | 'none'

function Mark({ v }: { v: Access }) {
  const { t } = useI18n()
  if (v === 'full') return <span className="inline-flex items-center gap-1 text-[12.5px] font-bold text-emerald-ink"><Check className="size-4" aria-hidden />{t('مرئي', 'Visible')}</span>
  if (v === 'teaser') return <span className="inline-flex items-center gap-1 text-[12.5px] font-bold text-gold-ink"><Minus className="size-4" aria-hidden />{t('مختصر', 'Teaser')}</span>
  return <span className="inline-flex items-center gap-1 text-[12.5px] text-ink-3"><X className="size-4" aria-hidden />{t('مخفي', 'Hidden')}</span>
}

/** What each audience sees — follows the tiered Talent Passport privacy rules. */
function useMatrix(p: Player) {
  const { t } = useI18n()
  const live = p.consent.profile && p.status === 'active' && p.visibility !== 'private'
  const pub = live && p.visibility === 'public'
  const scouts = live && p.consent.scoutVisibility
  const rows: { label: string; pub: Access; scouts: Access; academy: Access }[] = [
    { label: t('الاسم', 'Name'), pub: pub ? 'teaser' : 'none', scouts: scouts ? 'full' : 'none', academy: 'full' },
    { label: t('المركز والأكاديمية ومستوى التطور', 'Position, academy & development level'), pub: pub ? 'full' : 'none', scouts: scouts ? 'full' : 'none', academy: 'full' },
    { label: t('المهارات والتقييمات والإمكانات', 'Skills, assessments & potential'), pub: 'none', scouts: scouts ? 'full' : 'none', academy: 'full' },
    // Highlights are re-checked against publishing consent when shown (sel.videoPublishable): withdrawing it hides them publicly.
    { label: t('الملخصات المنشورة', 'Published highlights'), pub: pub && p.consent.publishing ? 'full' : 'none', scouts: scouts && p.consent.publishing ? 'full' : 'none', academy: 'full' },
    { label: t('ريل العائلة وفيديوهات التمارين', 'Family reel & drill videos'), pub: 'none', scouts: 'none', academy: 'full' },
    { label: t('ملاحظات المدرب التفصيلية', 'Detailed coach notes'), pub: 'none', scouts: 'none', academy: 'full' },
    { label: t('بيانات الاتصال بالأسرة', 'Family contact details'), pub: 'none', scouts: 'none', academy: 'full' },
  ]
  return rows
}

function Matrix({ p }: { p: Player }) {
  const { t } = useI18n()
  const rows = useMatrix(p)
  const heads = [t('الجمهور', 'Public'), t('كشّاف موثّق', 'Verified scout'), t('الأكاديمية', 'Academy')]
  return (
    <>
      {/* Cards on mobile */}
      <ul className="space-y-2 md:hidden">
        {rows.map((r) => (
          <li key={r.label} className="rounded-xl border border-line bg-surface-2 p-3">
            <p className="text-[13.5px] font-extrabold">{r.label}</p>
            <dl className="mt-2 grid grid-cols-3 gap-2">
              {[r.pub, r.scouts, r.academy].map((v, i) => (
                <div key={i}>
                  <dt className="text-[11px] font-bold text-ink-3">{heads[i]}</dt>
                  <dd><Mark v={v} /></dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      {/* Table from tablet up */}
      <div className="hidden overflow-x-auto scrollbar-thin md:block">
        <table className="w-full text-[13.5px]">
          <caption className="sr-only">{t('ما يراه كل طرف', 'What each audience sees')}</caption>
          <thead>
            <tr className="border-b border-line text-ink-2">
              <th scope="col" className="px-3 py-2 text-start text-[12px] font-bold">{t('البيانات', 'Data')}</th>
              {heads.map((h) => <th key={h} scope="col" className="px-3 py-2 text-start text-[12px] font-bold">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-b border-line/70 last:border-0">
                <th scope="row" className="px-3 py-2.5 text-start font-semibold">{r.label}</th>
                <td className="px-3 py-2.5"><Mark v={r.pub} /></td>
                <td className="px-3 py-2.5"><Mark v={r.scouts} /></td>
                <td className="px-3 py-2.5"><Mark v={r.academy} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[12px] text-ink-3">{t('«مختصر»: الاسم الأول والحرف الأول من اسم العائلة فقط. لا يرى أي طرف خارج الأكاديمية بيانات الاتصال.', '“Teaser”: first name and family initial only. Nobody outside the academy ever sees contact details.')}</p>
    </>
  )
}

export default function GuardianPrivacyPage() {
  const { state, actions } = useStore()
  const { t, tl, d, n } = useI18n()
  const toast = useToast()
  const status = useSigStatus()
  const children = sel.myChildren(state)
  const [active, setActive] = useState(children[0]?.id ?? '')
  const [withdraw, setWithdraw] = useState(false)
  const p = children.find((c) => c.id === active) ?? children[0]
  const saved = () => toast({ title: t('تم تحديث الصلاحيات', 'Permissions updated'), body: t('سُجّل التغيير في سجل التدقيق.', 'The change was recorded in the audit log.'), tone: 'ok' })
  const history = p ? state.audit.filter((a) => a.category === 'consent' && a.target.en === p.name.en) : []
  const granted = p ? [p.consent.profile, p.consent.publishing, p.consent.scoutVisibility].filter(Boolean).length : 0
  /** From 18 the player decides; the guardian's controls become read-only. */
  const adult = !!p && sel.adulthood(p).adult
  // Sharing with clubs and the scout view log depend on scouts, a later feature.
  const scouts = useShowLater()
  const visLabel = (v: Visibility) => (v === 'public' ? t('عام (عرض مختصر)', 'Public (teaser)') : v === 'scouts' ? t('الكشافون الموثقون', 'Verified scouts') : t('خاص', 'Private'))

  return (
    <StageGate requiredRoles={['guardian']}>
      <div className="mb-4"><Breadcrumbs items={[{ label: t('الرئيسية', 'Home'), to: '/guardian' }, { label: t('الخصوصية', 'Privacy') }]} /></div>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          identity={p ? <Avatar name={p.name.en} hue={p.hue} size={64} /> : undefined}
          eyebrow={t('الخصوصية والظهور', 'Privacy & visibility')}
          title={p ? t(`من يرى ${p.name.ar.split(' ')[0]}؟`, `Who can see ${p.name.en.split(' ')[0]}?`) : t('الخصوصية والظهور', 'Privacy & visibility')}
          subtitle={t('تحكم بما يُعرض عن أبنائك ومن يمكنه رؤيته. كل تغيير فوري ومسجّل.', 'Control what is shown about your children and who can see it. Every change is instant and recorded.')}
          stats={p ? [
            { label: t('موافقات ممنوحة', 'Consents given'), value: `${n(granted)}/${n(3)}`, hint: t('كل واحدة قابلة للسحب', 'each one can be withdrawn') },
            { label: t('مستوى الظهور', 'Visibility'), value: <span className="text-[15px]">{visLabel(p.visibility)}</span>, hint: t('موصى به للقُصّر: الكشافون', 'recommended for minors: scouts') },
          ] : undefined}
        />

        {children.length > 1 && <Tabs label={t('اختر الابن', 'Choose child')} value={p?.id ?? ''} onChange={setActive} tabs={children.map((c) => ({ id: c.id, label: tl(c.name) }))} />}

        <SigFrame status={!p ? 'empty' : status} empty={{ icon: ShieldCheck, title: t('لا يوجد أبناء مرتبطون', 'No linked children'), body: t('يرتبط ملف ابنك بحسابك عندما تقبل دعوة الأكاديمية الأولى.', 'Your child’s profile links to your account when you accept the academy’s first invitation.') }} skeleton={<div className="skeleton h-72 rounded-[var(--radius-card)]" />}>
          {p && (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
              <div className="min-w-0 space-y-6">
                <StageSection id="consents-h" kicker={t('الموافقات', 'Consents')} title={t('ما تسمح به', 'What you allow')} meaning={t('إيقاف الملف الرياضي يوقف النشر والظهور تلقائيًا.', 'Switching off the sports profile also stops publishing and visibility.')} action={<SlidersHorizontal className="size-5 text-ink-3" aria-hidden />}>
                  <div className="space-y-5">
                    <ConsentRenewalCard p={p} readOnly={adult} />
                    <AdulthoodCard p={p} />
                    <Toggle
                      checked={p.consent.profile}
                      disabled={adult}
                      onChange={(v) => { actions.updatePrivacy(p.id, { consent: v ? { profile: true } : { profile: false, publishing: false, scoutVisibility: false }, visibility: v ? p.visibility : 'private' }); saved() }}
                      label={t('الملف الرياضي', 'Sports profile')}
                      description={t('السماح للأكاديمية بإنشاء وإدارة الملف الرياضي.', 'Allow the academy to create and manage the sports profile.')}
                    />
                    <Toggle
                      checked={p.consent.publishing}
                      disabled={adult || !p.consent.profile}
                      onChange={(v) => { actions.updatePrivacy(p.id, { consent: { publishing: v } }); saved() }}
                      label={t('النشر العام — لاحقًا واختياري', 'Public publishing — later and optional')}
                      description={t('غير مطلوب لريل العائلة أو التقرير الشهري. يسمح بنشر ملخصات معتمدة على الملف العام. عند الإيقاف لا يُنشر أي ملخص جديد يظهر فيه ابنك، وتُخفى الملخصات المنشورة التي يظهر فيها عن الصفحات العامة.', 'Not needed for the family reel or monthly report. Allows approved highlights on the public profile. Switching it off blocks any new highlight featuring your child and hides published ones featuring them from public pages.')}
                    />
                    <Toggle
                      checked={p.consent.scoutVisibility}
                      disabled={adult || !p.consent.profile}
                      onChange={(v) => { actions.updatePrivacy(p.id, { consent: { scoutVisibility: v }, visibility: v ? (p.visibility === 'private' ? 'scouts' : p.visibility) : 'private' }); saved() }}
                      label={scouts ? t('الظهور للكشافين الموثقين', 'Visible to verified scouts') : t('الظهور للكشافين — لاحقًا واختياري', 'Visible to scouts — later and optional')}
                      description={t('الظهور في البحث. التواصل يمر عبر الأكاديمية وبموافقتك دائمًا.', 'Appear in search. Contact always goes through the academy with your approval.')}
                    />
                    <div className="flex flex-wrap gap-2 border-t border-line pt-4"><ConsentBadges player={p} /> <VisibilityBadge v={p.visibility} /></div>
                  </div>
                </StageSection>

                <StageSection id="vis-h" kicker={t('مستوى الظهور', 'Visibility level')} title={t('من يمكنه رؤية الملف؟', 'Who can see the profile?')} action={<Eye className="size-5 text-ink-3" aria-hidden />}>
                  <RadioGroup<Visibility>
                    name={`vis-${p.id}`}
                    value={p.visibility}
                    onChange={(v) => {
                      if (adult) return
                      if (v !== 'private' && !p.consent.profile) return toast({ title: t('فعّل الملف الرياضي أولًا', 'Enable the sports profile first'), tone: 'warn' })
                      actions.updatePrivacy(p.id, { visibility: v, consent: { scoutVisibility: v !== 'private' } })
                      saved()
                    }}
                    options={[
                      { value: 'public', label: t('عام', 'Public'), description: t('أي زائر يرى عرضًا تشويقيًا آمنًا فقط', 'Any visitor sees only a safe teaser') },
                      { value: 'scouts', label: t('الكشافون الموثقون فقط', 'Verified scouts only'), description: t('موصى به للقُصّر', 'Recommended for minors') },
                      { value: 'private', label: t('خاص', 'Private'), description: t('الأكاديمية والأسرة فقط', 'Academy and family only') },
                    ]}
                  />
                </StageSection>

                <StageSection id="matrix-h" kicker={t('شفافية كاملة', 'Full transparency')} title={t('ما يراه كل طرف', 'What each audience sees')} meaning={t('يتحدث تلقائيًا مع إعداداتك.', 'Updates automatically with your settings.')}>
                  <Matrix p={p} />
                  {scouts && <p className="mt-2 text-[12px] text-ink-3">{t('المشاركة المحددة مع نادٍ تفتح الملف كاملًا لكشّافيه فقط حتى تنتهي.', 'A targeted share with a club opens the full profile to its scouts only, until it ends.')}</p>}
                </StageSection>

                {scouts && <ShareSection p={p} readOnly={adult} />}
                <TransferSection p={p} readOnly={adult} />
              </div>

              <aside className="space-y-4" aria-label={t('أدوات البيانات', 'Data tools')}>
                <div className="panel p-5">
                  <div className="flex items-center gap-3">
                    <Avatar name={p.name.en} hue={p.hue} size={44} />
                    <div>
                      <p className="text-[15px] font-extrabold">{tl(p.name)}</p>
                      <p className="text-[12.5px] text-ink-2">{p.consent.updatedAt ? `${t('آخر تحديث', 'Last updated')} ${d(p.consent.updatedAt)}` : t('لم تُمنح موافقة بعد', 'No consent given yet')}</p>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-2">
                    <Button variant="secondary" icon={Download} className="min-h-11" onClick={() => {
                      const ok = downloadChildData(state, p.id, TODAY)
                      toast(ok
                        ? { title: t('نزل ملف بيانات ابنك', 'Your child’s data file is downloading'), body: t('ملف JSON فيه الملف والموافقات والتقييمات والتمارين واللقطات والتقارير — يُجهّز على جهازك.', 'A JSON file with the profile, consent, assessments, drills, clips and reports — built on your device.'), tone: 'ok' }
                        : { title: t('تعذّر التنزيل على هذا المتصفح', 'Download isn’t available in this browser'), tone: 'warn' })
                    }}>
                      {t('تنزيل بيانات ابني', 'Download my child’s data')}
                    </Button>
                    <Button variant="danger" icon={ShieldOff} className="min-h-11" disabled={adult} onClick={() => setWithdraw(true)}>{t('سحب كل الموافقات', 'Withdraw all consent')}</Button>
                  </div>
                  <p className="mt-3 rounded-xl bg-emerald-soft/60 p-3 text-[12.5px] text-ink-2"><b className="text-ink">{t('الملف ملك ابنك وأسرتك.', 'The profile belongs to your child and family.')}</b> {t('الأكاديمية تديره بإذنكم، ويمكنكم تنزيل كل بياناته في أي وقت.', 'The academy manages it with your permission, and you can download all of its data at any time.')}</p>
                  <p className="mt-3 text-[12px] text-ink-3">{t('السحب فوري: يُخفى الملف، وتُزال لقطاته من ريل العائلة والملخصات، وتُحذف فيديوهات تمارينه — في اللحظة نفسها.', 'Withdrawal is instant: the profile is hidden, his clips leave the family reel and highlights, and his drill videos are deleted — all at once.')}</p>
                </div>
                {scouts && <ViewLog p={p} />}
                <StageSection id="history-h" kicker={t('سجل', 'Record')} title={t('سجل الموافقات', 'Consent history')} action={<History className="size-5 text-ink-3" aria-hidden />}>
                  {history.length === 0 ? (
                    <p className="text-[13px] text-ink-2">{t('لا سجل بعد. كل قرار تتخذه يُضاف هنا بالتاريخ.', 'No history yet. Every decision you make is added here with its date.')}</p>
                  ) : (
                    <Timeline items={history.map((a) => ({ id: a.id, title: tl(a.action), meta: `${tl(a.actor)} · ${d(a.at)}`, tone: 'ok' }))} />
                  )}
                </StageSection>
              </aside>
            </div>
          )}
        </SigFrame>
      </div>
      {p && (
        <ConfirmDialog
          open={withdraw}
          onClose={() => setWithdraw(false)}
          onConfirm={() => {
            actions.updatePrivacy(p.id, { visibility: 'private', consent: { profile: false, publishing: false, scoutVisibility: false } })
            toast({ title: t('تم سحب كل الموافقات', 'All consent withdrawn'), body: t('أُخفي الملف، وأُزيلت لقطاته من الريل والملخصات، وحُذفت فيديوهات تمارينه.', 'The profile is hidden, your child’s clips were removed from the reel and highlights, and drill videos were deleted.'), tone: 'warn' })
          }}
          title={t('سحب كل الموافقات؟', 'Withdraw all consent?')}
          body={t(`سيُخفى ملف ${p.name.ar} عن الجميع فورًا، وتُزال لقطاته من ريل العائلة ومن كل الملخصات، وتُحذف فيديوهات تمارين البيت، ولن تُضاف له لقطات جديدة — ويُسجَّل ذلك في سجل الأكاديمية.`, `${p.name.en}'s profile will be hidden from everyone immediately, their clips removed from the family reel and every highlight, home-drill videos deleted, and no new clips added — and the change is recorded in the academy's audit log.`)}
          confirmLabel={t('سحب الموافقات', 'Withdraw consent')}
          tone="danger"
        />
      )}
    </StageGate>
  )
}

