import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, CheckCircle2, Clapperboard, Eye, ListPlus, MessageSquareShare, NotebookPen, Plus, Save, ScanSearch, Trash2 } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { CLIP_KIND_LABEL, POSITION_LABEL } from '../../lib/seed'
import { evidenceFor, potential } from '../../lib/experience'
import type { Player } from '../../lib/types'
import { Button, LinkButton, Textarea } from '../../components/ui/primitives'
import { Skeleton, useToast } from '../../components/ui/feedback'
import { ComparisonTable, fmtTime } from '../../components/ui/domain'
import { SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { ScoutLens } from '../../components/signature/talent'
import { useSpotlightMoment } from '../../components/signature/moment'
import { LENS_MAX, ShortlistModal } from './_shared'

/** Scout Lens comparison — North Star #7 (part 2). */
export default function ScoutCompare() {
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
  const toast = useToast()
  const status = useSigStatus()
  const { celebrate } = useSpotlightMoment()
  const [slPlayer, setSlPlayer] = useState<Player>()
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  // Re-checked against current scout-visibility consent, like the shortlist lens.
  const all = sel.comparePlayers(state)
  const players = all.slice(-LENS_MAX)
  const totalEvidence = players.reduce((s, p) => s + evidenceFor(state, p).count, 0)

  const onShortlistAdded = (p: Player) => {
    if (state.experience.seenMoments.includes('first-shortlist')) return
    actions.markMomentSeen('first-shortlist')
    setSlPlayer(undefined)
    celebrate({
      id: 'first-shortlist',
      kind: 'shortlist',
      eyebrow: t('أول موهبة في قائمتك المختصرة', 'First prospect on your shortlist'),
      title: tl(p.name),
      body: t('سنُعلمك عند إضافة لقطات أو تقييمات جديدة له. أي تواصل يتم عبر الأكاديمية وبموافقة الأسرة.', 'We’ll let you know when new clips or assessments are added. Any contact goes through the academy with family consent.'),
      identity: { name: tl(p.name), jersey: p.jersey, hue: p.hue, caption: tl(POSITION_LABEL[p.position]) },
      next: { label: t('افتح قوائمي المختصرة', 'Open my shortlists'), to: '/scout/shortlists' },
    })
  }

  const saveNote = (p: Player) => {
    actions.setScoutNote(p.id, (drafts[p.id] ?? state.experience.scoutNotes[p.id] ?? '').trim())
    toast({ title: t('حُفظت ملاحظتك في دفتر التقييم', 'Saved to your evaluation notebook'), body: tl(p.name), tone: 'ok' })
  }

  return (
    <StageGate requiredRoles={['scout']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          eyebrow={t('عدسة الكشّاف', 'Scout Lens')}
          title={t('المقارنة تحت العدسة', 'Comparison under the lens')}
          subtitle={t('قارن حتى ٣ مواهب بالأدلة: المهارات، الحالي مقابل الإمكانات، واللقطات التي اعتمدها المدربون. لا تُعرض أي بيانات تواصل شخصية.', 'Compare up to 3 prospects on evidence: skills, current vs potential, and coach-approved clips. No personal contact data is shown.')}
          stats={players.length ? [
            { label: t('تحت العدسة', 'Under the lens'), value: `${n(players.length)}/${n(LENS_MAX)}` },
            { label: t('مجموع الأدلة', 'Total evidence'), value: n(totalEvidence), hint: t('لقطات وتقييمات وملاحظات', 'Clips, assessments, notes') },
            { label: t('أعلى إمكانات', 'Highest potential'), value: n(Math.max(...players.map((p) => potential(p).potential))), hint: tl([...players].sort((a, b) => potential(b).potential - potential(a).potential)[0].name) },
          ] : undefined}
          actions={players.length > 0 ? (
            <>
              <LinkButton to="/scout/search" variant="gold" size="sm" icon={Plus}>{t('أضف موهبة', 'Add a prospect')}</LinkButton>
              <Button variant="outline-light" size="sm" icon={Trash2} onClick={actions.clearCompare}>{t('امسح العدسة', 'Clear the lens')}</Button>
            </>
          ) : undefined}
        />

        {players.length === 0 && status === 'ready' ? (
          <div className="flex flex-col items-center gap-3 rounded-[28px] border border-dashed border-line-strong bg-surface/60 px-6 py-14 text-center">
            <span className="grid size-14 place-items-center rounded-2xl bg-gold-soft text-gold"><ScanSearch className="size-7" aria-hidden /></span>
            <h2 className="text-[18px] font-extrabold">{t('ضع موهبة تحت العدسة', 'Put a prospect under the lens')}</h2>
            <p className="max-w-md text-[13.5px] text-ink-2">{t('من صفحة الاكتشاف اضغط «ضع تحت العدسة» على حتى ٣ مواهب. ستظهر هنا مهاراتهم وإمكاناتهم ولقطاتهم الموثّقة جنبًا إلى جنب.', 'From discovery, tap “Add to lens” on up to 3 prospects. Their skills, potential and verified clips appear here side by side.')}</p>
            <LinkButton to="/scout/search" variant="gold" icon={Plus}>{t('اذهب إلى اكتشاف المواهب', 'Go to talent discovery')}</LinkButton>
          </div>
        ) : (
          <>
            <ScoutLens state={state} players={players} status={status} onRemove={(id) => actions.toggleCompare(id)} />
            {all.length > LENS_MAX && <p className="text-[12px] text-ink-3">{t('تعرض العدسة آخر ٣ مواهب أضفتها.', 'The lens shows the last 3 prospects you added.')}</p>}

            <section aria-labelledby="evidence-h">
              <h2 id="evidence-h" className="mb-3 text-[18px] font-extrabold">{t('الأدلة ودفتر التقييم', 'Evidence & evaluation notebook')}</h2>
              <SigFrame status={status} skeleton={<div className="grid gap-4 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-96 rounded-[22px]" />)}</div>}>
                <ul className="grid gap-4 lg:grid-cols-3">
                  {players.map((p) => {
                    const ev = evidenceFor(state, p)
                    const stored = state.experience.scoutNotes[p.id] ?? ''
                    const draft = drafts[p.id] ?? stored
                    const saved = draft.trim() === stored.trim()
                    const noteId = `note-${p.id}`
                    return (
                      <li key={p.id}>
                        <StageSection
                          className="h-full"
                          id={`ev-${p.id}`}
                          kicker={`${tl(POSITION_LABEL[p.position])} · #${p.jersey}`}
                          title={tl(p.name)}
                          action={<Link to={`/p/${p.id}`} className="inline-flex items-center gap-1 text-[12.5px] font-extrabold text-gold-ink hover:underline"><Eye className="size-3.5" aria-hidden />{t('الجواز', 'Passport')}</Link>}
                        >
                          <h3 className="flex items-center gap-1.5 text-[13px] font-extrabold"><Clapperboard className="size-4 text-cyan-ink" aria-hidden />{t('أدلة الفيديو', 'Video evidence')}</h3>
                          {ev.clips.length === 0 ? (
                            <p className="mt-2 rounded-xl border border-dashed border-line p-3 text-[12.5px] text-ink-2">{t('لا لقطات موثّقة بعد. يمكنك طلب حضور مباراة أو حصة عبر الأكاديمية.', 'No verified clips yet. You can request to attend a match or session via the academy.')}</p>
                          ) : (
                            <ul className="mt-2 space-y-1.5">
                              {ev.clips.slice(0, 4).map((c) => (
                                <li key={c.id} className="flex items-center gap-2.5 rounded-xl border border-line bg-surface-2 px-3 py-2">
                                  <CheckCircle2 className="size-4 shrink-0 text-emerald" aria-hidden />
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-[12.5px] font-bold">{tl(c.label)}</span>
                                    <span className="block truncate text-[11px] text-ink-3">{tl(CLIP_KIND_LABEL[c.kind])} · {tl(sel.video(state, c.videoId)?.title)}</span>
                                  </span>
                                  <bdi dir="ltr" className="text-[11.5px] font-bold text-ink-2 num">{fmtTime(c.start)}</bdi>
                                </li>
                              ))}
                              {ev.clips.length > 4 && <li className="text-[11.5px] text-ink-3">{t(`+${n(ev.clips.length - 4)} لقطات أخرى في الجواز`, `+${ev.clips.length - 4} more clips in the passport`)}</li>}
                            </ul>
                          )}

                          <div className="mt-4">
                            <label htmlFor={noteId} className="flex items-center gap-1.5 text-[13px] font-extrabold"><NotebookPen className="size-4 text-gold" aria-hidden />{t('دفتر التقييم', 'Evaluation notebook')}</label>
                            <Textarea id={noteId} rows={4} className="mt-2" value={draft} onChange={(e) => setDrafts((x) => ({ ...x, [p.id]: e.target.value }))} placeholder={t('ما الذي رأيته؟ نقاط القوة، ما يحتاج تأكيدًا، والخطوة التالية…', 'What did you see? Strengths, what needs confirming, next step…')} />
                            <div className="mt-2 flex items-center justify-between gap-2">
                              <p className="text-[11.5px] text-ink-3" aria-live="polite">{saved ? (stored ? t('محفوظ', 'Saved') : t('لا ملاحظات بعد', 'No notes yet')) : t('تغييرات غير محفوظة', 'Unsaved changes')}</p>
                              <Button size="sm" variant="secondary" icon={Save} disabled={saved} onClick={() => saveNote(p)}>{t('حفظ', 'Save')}</Button>
                            </div>
                          </div>

                          <div className="mt-4 flex gap-2 border-t border-line pt-4">
                            <Button size="sm" variant="secondary" icon={ListPlus} className="flex-1" onClick={() => setSlPlayer(p)}>{t('قائمة مختصرة', 'Shortlist')}</Button>
                            <LinkButton size="sm" variant="gold" to={`/scout/contact/${p.id}`} icon={MessageSquareShare} className="flex-1">{t('تواصل عبر الأكاديمية', 'Contact via academy')}</LinkButton>
                          </div>
                        </StageSection>
                      </li>
                    )
                  })}
                </ul>
              </SigFrame>
            </section>

            {status === 'ready' && (
              <details className="panel group p-4 sm:p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[15px] font-extrabold">
                  {t('الأرقام الخام: الإحصاءات جنبًا إلى جنب', 'Raw numbers: stats side by side')}
                  <ArrowRight className="size-4 rotate-90 text-ink-3 transition-transform group-open:-rotate-90" aria-hidden />
                </summary>
                <div className="mt-4">
                  <ComparisonTable players={players} academies={state.academies} />
                  <p className="mt-2 text-[12px] text-ink-2">{t('▲ أفضل قيمة في كل مؤشر. البيانات مقدمة من الأكاديميات ومراجعة من المدربين.', '▲ Best value per metric. Data is provided by academies and reviewed by coaches.')}</p>
                </div>
              </details>
            )}
          </>
        )}
      </div>
      <ShortlistModal player={slPlayer} open={!!slPlayer} onClose={() => setSlPlayer(undefined)} onAdded={onShortlistAdded} />
    </StageGate>
  )
}
