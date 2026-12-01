import { useState } from 'react'
import { Link } from 'react-router'
import { ClipboardPen, FileBarChart, NotebookPen, Plus, Star } from 'lucide-react'
import { Avatar, Badge, Button, Chip, Field, Select, Textarea, cn } from '../../components/ui/primitives'
import { useToast } from '../../components/ui/feedback'
import { SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { useSpotlightMoment } from '../../components/signature/moment'
import { useI18n } from '../../lib/i18n'
import { POSITION_LABEL } from '../../lib/seed'
import { sel, useStore } from '../../lib/store'
import type { CoachNote } from '../../lib/types'
import { coachTeamIds } from './coachScope'

type Cat = CoachNote['category']

/** Quick feedback capture + filterable assessment history (internal coaching notes). */
export default function NotesPage() {
  const { state, actions } = useStore()
  const { t, tl, n, d } = useI18n()
  const toast = useToast()
  const status = useSigStatus()
  const { celebrate } = useSpotlightMoment()
  const teamIds = coachTeamIds(state)
  const squad = state.players.filter((p) => teamIds.includes(p.teamId))
  const [player, setPlayer] = useState('all')
  const [cat, setCat] = useState<'all' | Cat>('all')
  const [form, setForm] = useState({ playerId: squad[0]?.id ?? '', category: 'technical' as Cat, rating: 4, text: '' })
  const [err, setErr] = useState(false)

  const catLabel: Record<Cat, string> = { technical: t('فني', 'Technical'), tactical: t('تكتيكي', 'Tactical'), physical: t('بدني', 'Physical'), mental: t('ذهني', 'Mental') }
  const catTone: Record<Cat, 'info' | 'gold' | 'emerald' | 'neutral'> = { technical: 'info', tactical: 'gold', physical: 'emerald', mental: 'neutral' }
  const squadNotes = state.coachNotes.filter((c) => squad.some((p) => p.id === c.playerId))
  const notes = squadNotes
    .filter((c) => player === 'all' || c.playerId === player)
    .filter((c) => cat === 'all' || c.category === cat)
    .sort((a, b) => b.date.localeCompare(a.date))
  const weekAgo = '2026-11-23'
  const thisWeek = squadNotes.filter((c) => c.date >= weekAgo).length
  const covered = new Set(squadNotes.map((c) => c.playerId)).size
  const quickPhrases = [
    t('قرار ممتاز تحت الضغط', 'Great decision under pressure'),
    t('ارفع رأسك قبل التمرير', 'Lift your head before passing'),
    t('تمركز ذكي بين الخطوط', 'Smart positioning between the lines'),
    t('استخدم القدم الضعيفة أكثر', 'Use the weaker foot more'),
  ]

  const submit = () => {
    const p = sel.player(state, form.playerId)
    if (!p || form.text.trim().length < 5) {
      setErr(true)
      return
    }
    actions.addCoachNote({ playerId: p.id, category: form.category, rating: form.rating, text: form.text.trim() })
    toast({ title: t('تمت إضافة الملاحظة', 'Note added'), body: t('أُضيفت إلى تقرير تطوره وجواز موهبته.', 'Added to the development report and Talent Passport.'), tone: 'ok' })
    setForm({ ...form, text: '' })
    setErr(false)
    if (!state.experience.seenMoments.includes('first-evaluation')) {
      actions.markMomentSeen('first-evaluation')
      celebrate({
        id: 'first-evaluation',
        kind: 'evaluation',
        eyebrow: t('تقييم مكتمل', 'Assessment complete'),
        title: t(`أنت تصنع ${p.name.ar.split(' ')[0]}`, `You’re shaping ${p.name.en.split(' ')[0]}`),
        body: t('تقييمك أصبح دليلًا موثّقًا في رحلته — يراه اللاعب وأسرته، ويعتمد عليه الكشّافون.', 'Your assessment is now verified evidence on his journey — seen by the player and family, relied on by scouts.'),
        identity: { name: tl(p.name), jersey: p.jersey, hue: p.hue, caption: tl(POSITION_LABEL[p.position]) },
        next: { label: t('التقييم التالي', 'Next assessment'), to: '/coach/notes' },
      })
    }
  }

  return (
    <StageGate requiredRoles={['coach', 'academy_owner']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          eyebrow={t('تقييم سريع', 'Quick feedback')}
          title={t('سجّل ملاحظة في أقل من دقيقة', 'Capture feedback in under a minute')}
          subtitle={t('ملاحظات داخلية للمدربين — لا تظهر للكشّافين ولا على الملف العام، لكنها تبني قصة تطور اللاعب.', 'Internal coaching notes — never shown to scouts or on public profiles, but they build each player’s progress story.')}
          stats={[
            { label: t('ملاحظات هذا الأسبوع', 'Notes this week'), value: n(thisWeek), hint: t('الاستمرارية أهم من الكثرة', 'consistency beats volume') },
            { label: t('لاعبون لديهم ملاحظات', 'Players with notes'), value: `${n(covered)}/${n(squad.length)}`, hint: t('كل لاعب يستحق ملاحظة', 'every player deserves a note') },
          ]}
        />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <StageSection id="history-h" kicker={t('السجل', 'History')} title={t('سجل الملاحظات والتقييم', 'Notes & assessment history')} meaning={t('صفِّ حسب اللاعب أو الفئة.', 'Filter by player or category.')}>
            <div className="mb-4 grid gap-3 sm:grid-cols-2">
              <Field label={t('اللاعب', 'Player')} htmlFor="nf-p">
                <Select id="nf-p" value={player} onChange={(e) => setPlayer(e.target.value)} options={[{ value: 'all', label: t('كل اللاعبين', 'All players') }, ...squad.map((p) => ({ value: p.id, label: tl(p.name) }))]} />
              </Field>
              <Field label={t('الفئة', 'Category')} htmlFor="nf-c">
                <Select id="nf-c" value={cat} onChange={(e) => setCat(e.target.value as 'all' | Cat)} options={[{ value: 'all', label: t('كل الفئات', 'All categories') }, ...(Object.keys(catLabel) as Cat[]).map((k) => ({ value: k, label: catLabel[k] }))]} />
              </Field>
            </div>
            <SigFrame status={status} empty={{ icon: NotebookPen, title: t('أول ملاحظة تبدأ القصة', 'The first note starts the story'), body: t('سجّل ملاحظة سريعة بعد حصة اليوم — تظهر فورًا في تقرير تطور اللاعب.', 'Capture a quick note after today’s session — it appears instantly in the player’s development report.') }}>
              {notes.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-line p-4 text-[13px] text-ink-2">{t('لا توجد ملاحظات مطابقة لهذه التصفية — جرّب لاعبًا أو فئة أخرى.', 'No notes match this filter — try another player or category.')}</p>
              ) : (
                <ul className="space-y-3">
                  {notes.map((c) => {
                    const p = sel.player(state, c.playerId)
                    return (
                      <li key={c.id} className="rounded-2xl border border-line bg-surface-2 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={p?.name.en ?? '?'} hue={p?.hue} size={38} />
                            <div>
                              <b className="block text-[14.5px]">{tl(p?.name)}</b>
                              <span className="text-[12px] text-ink-2">{tl(c.author)} · {d(c.date)}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge tone={catTone[c.category]}>{catLabel[c.category]}</Badge>
                            <span className="flex" aria-label={t(`تقييم ${c.rating} من 5`, `Rated ${c.rating} of 5`)}>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={cn('size-4', i < c.rating ? 'fill-gold text-gold' : 'text-line-strong')} aria-hidden />)}</span>
                          </div>
                        </div>
                        <p className="mt-2 text-[14px] leading-relaxed" dir="auto">{c.text}</p>
                        {p && (
                          <Link to={`/coach/players/${p.id}/report`} className="mt-2 inline-flex items-center gap-1 text-[13px] font-bold text-cyan-ink hover:underline">
                            <FileBarChart className="size-4" aria-hidden /> {t('تقرير التطور', 'Development report')}
                          </Link>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </SigFrame>
          </StageSection>

          <section aria-labelledby="new-h" className="panel h-fit space-y-4 p-4 sm:p-5 lg:sticky lg:top-[calc(var(--tb)+5rem)]">
            <header className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-[var(--role-a)] text-navy"><ClipboardPen className="size-[18px]" aria-hidden /></span>
              <div>
                <h2 id="new-h" className="text-[16px] font-extrabold">{t('ملاحظة جديدة', 'New note')}</h2>
                <p className="text-[12px] text-ink-2">{t('ملاحظة واحدة قابلة للتطبيق في الحصة القادمة.', 'One note the player can act on next session.')}</p>
              </div>
            </header>
            <Field label={t('اللاعب', 'Player')} htmlFor="nn-p">
              <Select id="nn-p" value={form.playerId} onChange={(e) => setForm({ ...form, playerId: e.target.value })} options={squad.map((p) => ({ value: p.id, label: tl(p.name) }))} />
            </Field>
            <fieldset>
              <legend className="mb-2 text-[13px] font-bold">{t('الفئة', 'Category')}</legend>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(catLabel) as Cat[]).map((k) => <Chip key={k} selected={form.category === k} onClick={() => setForm({ ...form, category: k })}>{catLabel[k]}</Chip>)}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-[13px] font-bold">{t('التقييم', 'Rating')}</legend>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((v) => (
                  <button key={v} type="button" aria-pressed={form.rating === v} aria-label={t(`${v} من 5`, `${v} of 5`)} onClick={() => setForm({ ...form, rating: v })} className={cn('grid size-11 place-items-center rounded-xl border transition-colors', v <= form.rating ? 'border-gold/60 bg-gold-soft text-gold' : 'border-line bg-surface-2 text-ink-3')}>
                    <Star className={cn('size-5', v <= form.rating && 'fill-current')} aria-hidden />
                  </button>
                ))}
              </div>
            </fieldset>
            <Field label={t('الملاحظة', 'Note')} htmlFor="nn-t" required error={err ? t('اكتب ملاحظة قصيرة على الأقل', 'Write at least a short note') : undefined}>
              <Textarea id="nn-t" aria-invalid={err} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder={t('مثال: قرار ممتاز في التمرير الطولي', 'e.g. Excellent decision-making on long passes')} />
            </Field>
            <div className="flex flex-wrap gap-1.5" aria-label={t('عبارات سريعة', 'Quick phrases')}>
              {quickPhrases.map((q) => (
                <button key={q} type="button" onClick={() => setForm({ ...form, text: form.text ? `${form.text} — ${q}` : q })} className="rounded-full border border-line px-2.5 py-1 text-[12px] font-semibold text-ink-2 hover:border-line-strong hover:text-ink">{q}</button>
              ))}
            </div>
            <Button block icon={Plus} onClick={submit}>{t('إضافة الملاحظة', 'Add note')}</Button>
          </section>
        </div>
      </div>
    </StageGate>
  )
}
