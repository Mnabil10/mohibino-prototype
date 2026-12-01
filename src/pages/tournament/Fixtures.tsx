import { useState } from 'react'
import { CalendarPlus, Clock3, MapPin, Megaphone, PenLine, Trophy } from 'lucide-react'
import { useI18n, l } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import type { Fixture } from '../../lib/types'
import { Button, DateField, Field, Input, LinkButton, Select, cn } from '../../components/ui/primitives'
import { EmptyState, Modal, Skeleton, useToast } from '../../components/ui/feedback'
import { SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { TournamentPicker, TournamentStatusBadge, computeStandings, useTeamName } from './_shared'

export default function TournamentFixtures() {
  const { state, actions } = useStore()
  const { t, tl, d, n } = useI18n()
  const toast = useToast()
  const status = useSigStatus()
  const [tid, setTid] = useState(state.tournaments[0]?.id ?? '')
  const tr = state.tournaments.find((x) => x.id === tid) ?? state.tournaments[0]
  const teamName = useTeamName(tr)
  const [scoring, setScoring] = useState<Fixture>()
  const [score, setScore] = useState<[string, string]>(['0', '0'])
  const [adding, setAdding] = useState(false)
  const [nf, setNf] = useState({ home: '', away: '', date: '', time: '18:00', round: '' })

  if (!tr) {
    return (
      <StageGate requiredRoles={['organizer']}>
        <h1 className="sr-only">{t('الفرق والمباريات', 'Teams & fixtures')}</h1>
        <div className="panel"><EmptyState icon={Trophy} title={t('لا توجد بطولات بعد', 'No tournaments yet')} body={t('أنشئ بطولة ليُولَّد جدولها تلقائيًا وتدخل النتائج هنا.', 'Create a tournament — its fixtures are generated automatically and results are entered here.')} action={<LinkButton to="/tournament/setup">{t('إنشاء بطولة', 'Create tournament')}</LinkButton>} /></div>
      </StageGate>
    )
  }

  const groups = tr.format === 'groups_knockout' ? Array.from(new Set(tr.teams.map((x) => x.group))).sort() : ['all']
  const byDate = Array.from(new Set(tr.fixtures.map((f) => f.date))).sort()
  const openScore = (f: Fixture) => {
    setScoring(f)
    setScore([String(f.score?.[0] ?? 0), String(f.score?.[1] ?? 0)])
  }
  const saveScore = () => {
    if (!scoring) return
    const s: [number, number] = [Math.max(0, Number(score[0]) || 0), Math.max(0, Number(score[1]) || 0)]
    actions.updateTournament(tr.id, (x) => ({ ...x, status: x.status === 'registration' ? 'live' : x.status, fixtures: x.fixtures.map((f) => (f.id === scoring.id ? { ...f, score: s } : f)) }))
    toast({ title: t('تم حفظ النتيجة', 'Score saved'), body: `${teamName(scoring.home)} ${s[0]} – ${s[1]} ${teamName(scoring.away)}` })
    setScoring(undefined)
  }
  const openAdd = () => {
    setNf({ home: tr.teams[0]?.id ?? '', away: tr.teams[1]?.id ?? '', date: tr.start, time: '18:00', round: '' })
    setAdding(true)
  }
  const addValid = nf.home && nf.away && nf.home !== nf.away && nf.date
  const addFixture = () => {
    if (!addValid) return
    const f: Fixture = { id: `fx-${Date.now().toString(36)}`, round: nf.round.trim() ? l(nf.round.trim(), nf.round.trim()) : l('مباراة إضافية', 'Extra match'), home: nf.home, away: nf.away, date: nf.date, time: nf.time, venue: tr.venue }
    actions.updateTournament(tr.id, (x) => ({ ...x, fixtures: [...x.fixtures, f] }))
    toast({ title: t('أضيفت المباراة', 'Fixture added') })
    setAdding(false)
  }
  const teamOpts = tr.teams.map((x) => ({ value: x.id, label: tl(x.name) }))

  const played = tr.fixtures.filter((f) => f.score).length

  return (
    <StageGate requiredRoles={['organizer']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          eyebrow={<span className="inline-flex flex-wrap items-center gap-2">{t('غرفة يوم المباراة · الجدول', 'Matchday control · Fixtures')} <TournamentStatusBadge status={tr.status} /></span>}
          title={t('الفرق والمباريات', 'Teams & fixtures')}
          subtitle={tl(tr.name)}
          stats={[
            { label: t('لُعبت', 'Played'), value: `${n(played)}/${n(tr.fixtures.length)}`, hint: t('كل نتيجة تحدّث الترتيب العام فورًا', 'each result updates public standings instantly') },
            { label: t('الفرق', 'Teams'), value: n(tr.teams.length) },
          ]}
          actions={
            <>
              <Button variant="outline-light" size="sm" icon={CalendarPlus} onClick={openAdd}>{t('إضافة مباراة', 'Add fixture')}</Button>
              <Button variant="gold" size="sm" icon={Megaphone} onClick={() => toast({ title: t('تم نشر الجدول (محاكاة)', 'Schedule published (simulated)'), body: t('أُشعرت الأكاديميات المشاركة وحُدّثت الصفحة العامة.', 'Participating academies were notified and the public page updated.') })}>{t('نشر الجدول', 'Publish schedule')}</Button>
            </>
          }
        />
        <TournamentPicker tournaments={state.tournaments} value={tr.id} onChange={setTid} />

        <SigFrame status={status} skeleton={<div className="space-y-3"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>} empty={{ icon: CalendarPlus, title: t('لا مباريات بعد', 'No fixtures yet'), body: t('أضف أول مباراة — تظهر هنا كلوحة نتائج وتُحدّث الترتيب عند إدخال النتيجة.', 'Add the first fixture — it appears here as a scoreboard and updates standings when you enter the result.'), action: <Button onClick={openAdd}>{t('إضافة مباراة', 'Add fixture')}</Button> }}>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="min-w-0 space-y-5">
              {byDate.length === 0 && <div className="panel"><EmptyState compact title={t('لا توجد مباريات بعد', 'No fixtures yet')} body={t('أضف أول مباراة لبدء الجدول.', 'Add the first fixture to start the schedule.')} action={<Button onClick={openAdd}>{t('إضافة مباراة', 'Add fixture')}</Button>} /></div>}
              {byDate.map((date) => (
                <StageSection key={date} title={d(date, { weekday: 'long', day: 'numeric', month: 'long' })} kicker={t('يوم مباراة', 'Matchday')}>
                  <ul className="space-y-2.5">
                    {tr.fixtures.filter((f) => f.date === date).sort((a, b) => a.time.localeCompare(b.time)).map((f) => {
                      const done = !!f.score
                      return (
                        <li key={f.id} className={cn('overflow-hidden rounded-2xl border', done ? 'border-line bg-surface-2' : 'border-gold/40 bg-surface-2')}>
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-1.5 text-[11.5px] font-bold text-ink-3">
                            <span>{tl(f.round)}</span>
                            <span className="flex items-center gap-3">
                              <span className="inline-flex items-center gap-1"><Clock3 className="size-3" aria-hidden /><bdi dir="ltr" className="num">{f.time}</bdi></span>
                              <span className="inline-flex items-center gap-1"><MapPin className="size-3" aria-hidden />{tl(f.venue)}</span>
                            </span>
                          </div>
                          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-3 py-3 sm:gap-4">
                            <p className="truncate text-end text-[14px] font-extrabold">{teamName(f.home)}</p>
                            <div className={cn('flex items-center gap-1 rounded-xl px-3 py-1.5 font-en text-[20px] font-black num', done ? 'bg-navy text-white' : 'bg-inset text-ink-3')} dir="ltr" aria-label={done ? t(`النتيجة ${f.score![0]} - ${f.score![1]}`, `Score ${f.score![0]} - ${f.score![1]}`) : t('لم تُلعب', 'Not played')}>
                              <span>{done ? f.score![0] : '–'}</span><span className="text-[14px] opacity-60">:</span><span>{done ? f.score![1] : '–'}</span>
                            </div>
                            <p className="truncate text-[14px] font-extrabold">{teamName(f.away)}</p>
                          </div>
                          <div className="flex justify-center border-t border-line px-3 py-2">
                            <Button size="sm" variant={done ? 'ghost' : 'secondary'} icon={PenLine} onClick={() => openScore(f)}>{done ? t('تعديل', 'Edit') : t('إدخال النتيجة', 'Enter score')}</Button>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </StageSection>
              ))}
            </div>
            <div className="min-w-0 space-y-5">
              {groups.map((g) => {
                const rows = computeStandings(tr, g === 'all' ? undefined : g)
                return (
                  <StageSection key={g} kicker={t('الترتيب', 'Standings')} title={tr.format === 'groups_knockout' ? t(`ترتيب المجموعة ${g}`, `Group ${g} standings`) : t('الترتيب', 'Standings')} meaning={t('فوز ٣ نقاط، تعادل نقطة. الفرق في الأهداف عند التساوي.', 'Win 3 pts, draw 1. Goal difference breaks ties.')}>
                    <div className="overflow-x-auto">
                      <table className="w-full text-[13px]">
                        <caption className="sr-only">{t('جدول الترتيب', 'Standings table')}</caption>
                        <thead>
                          <tr className="text-ink-2">
                            <th scope="col" className="px-2 py-2 text-start">{t('الفريق', 'Team')}</th>
                            {[t('لعب', 'P'), t('ف', 'W'), t('ت', 'D'), t('خ', 'L'), t('±', 'GD'), t('ن', 'Pts')].map((h) => <th key={h} scope="col" className="px-1.5 py-2 text-center">{h}</th>)}
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((r, i) => (
                            <tr key={r.id} className={cn('border-t border-line/70', i < 2 && 'bg-emerald-soft/40')}>
                              <th scope="row" className="px-2 py-2 text-start font-bold"><span className="me-1 text-ink-2 num">{i + 1}</span>{teamName(r.id)}</th>
                              {[r.p, r.w, r.d, r.l, r.gf - r.ga].map((v, k) => <td key={k} className="px-1.5 py-2 text-center num">{v}</td>)}
                              <td className="px-1.5 py-2 text-center font-extrabold text-emerald-ink num">{r.pts}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </StageSection>
                )
              })}
            </div>
          </div>
        </SigFrame>
      </div>

      <Modal open={!!scoring} onClose={() => setScoring(undefined)} title={t('إدخال النتيجة', 'Enter score')} description={scoring && tl(scoring.round)} size="sm" footer={<><Button variant="secondary" onClick={() => setScoring(undefined)}>{t('إلغاء', 'Cancel')}</Button><Button onClick={saveScore}>{t('حفظ النتيجة', 'Save score')}</Button></>}>
        {scoring && (
          <div className="grid grid-cols-2 gap-3">
            <Field label={teamName(scoring.home)} htmlFor="s-h"><Input id="s-h" type="number" min={0} inputMode="numeric" value={score[0]} onChange={(e) => setScore([e.target.value, score[1]])} /></Field>
            <Field label={teamName(scoring.away)} htmlFor="s-a"><Input id="s-a" type="number" min={0} inputMode="numeric" value={score[1]} onChange={(e) => setScore([score[0], e.target.value])} /></Field>
          </div>
        )}
      </Modal>
      <Modal open={adding} onClose={() => setAdding(false)} title={t('إضافة مباراة', 'Add fixture')} footer={<><Button variant="secondary" onClick={() => setAdding(false)}>{t('إلغاء', 'Cancel')}</Button><Button disabled={!addValid} onClick={addFixture}>{t('إضافة', 'Add')}</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('المضيف', 'Home')} htmlFor="nf-h"><Select id="nf-h" value={nf.home} onChange={(e) => setNf({ ...nf, home: e.target.value })} options={teamOpts} /></Field>
          <Field label={t('الضيف', 'Away')} htmlFor="nf-a" error={nf.home === nf.away ? t('اختر فريقين مختلفين', 'Pick two different teams') : undefined}><Select id="nf-a" value={nf.away} onChange={(e) => setNf({ ...nf, away: e.target.value })} options={teamOpts} /></Field>
          <Field label={t('التاريخ', 'Date')} htmlFor="nf-d"><DateField id="nf-d" value={nf.date} onChange={(e) => setNf({ ...nf, date: e.target.value })} /></Field>
          <Field label={t('الوقت', 'Time')} htmlFor="nf-t"><Input id="nf-t" type="time" value={nf.time} onChange={(e) => setNf({ ...nf, time: e.target.value })} /></Field>
          <Field label={t('الدور', 'Round')} htmlFor="nf-r" className="sm:col-span-2"><Input id="nf-r" value={nf.round} onChange={(e) => setNf({ ...nf, round: e.target.value })} placeholder={t('مثال: مباراة تحديد المركز الثالث', 'e.g. Third-place match')} /></Field>
        </div>
      </Modal>
    </StageGate>
  )
}
