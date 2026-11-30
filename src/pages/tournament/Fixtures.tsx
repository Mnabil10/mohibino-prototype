import { useState } from 'react'
import { CalendarPlus, Megaphone, PenLine, Trophy } from 'lucide-react'
import { useI18n, l } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import type { Fixture } from '../../lib/types'
import { PageHeader } from '../../components/layout/shell'
import { Badge, Button, Card, CardHeader, DateField, Field, Input, LinkButton, Select } from '../../components/ui/primitives'
import { EmptyState, Modal, ScreenState, useToast } from '../../components/ui/feedback'
import { DataTable } from '../../components/ui/data'
import { TournamentPicker, TournamentStatusBadge, computeStandings, useTeamName } from './_shared'

export default function TournamentFixtures() {
  const { state, actions } = useStore()
  const { t, tl, d } = useI18n()
  const toast = useToast()
  const [tid, setTid] = useState(state.tournaments[0]?.id ?? '')
  const tr = state.tournaments.find((x) => x.id === tid) ?? state.tournaments[0]
  const teamName = useTeamName(tr)
  const [scoring, setScoring] = useState<Fixture>()
  const [score, setScore] = useState<[string, string]>(['0', '0'])
  const [adding, setAdding] = useState(false)
  const [nf, setNf] = useState({ home: '', away: '', date: '', time: '18:00', round: '' })

  if (!tr) {
    return (
      <>
        <PageHeader title={t('الفرق والمباريات', 'Teams & fixtures')} />
        <Card><EmptyState icon={Trophy} title={t('لا توجد بطولات', 'No tournaments')} action={<LinkButton to="/tournament/setup">{t('إنشاء بطولة', 'Create tournament')}</LinkButton>} /></Card>
      </>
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

  return (
    <>
      <PageHeader
        title={t('الفرق والمباريات', 'Teams & fixtures')}
        subtitle={tl(tr.name)}
        crumbs={[{ label: t('البطولات', 'Tournaments'), to: '/tournament' }, { label: t('الجدول', 'Fixtures') }]}
        badge={<TournamentStatusBadge status={tr.status} />}
        actions={
          <>
            <Button variant="secondary" icon={CalendarPlus} onClick={openAdd}>{t('إضافة مباراة', 'Add fixture')}</Button>
            <Button icon={Megaphone} onClick={() => toast({ title: t('تم نشر الجدول (محاكاة)', 'Schedule published (simulated)'), body: t('أُشعرت الأكاديميات المشاركة وحُدّثت الصفحة العامة.', 'Participating academies were notified and the public page updated.') })}>{t('نشر الجدول', 'Publish schedule')}</Button>
          </>
        }
      />
      <div className="mb-5"><TournamentPicker tournaments={state.tournaments} value={tr.id} onChange={setTid} /></div>
      <ScreenState requiredRoles={['organizer']} empty={<EmptyState title={t('لا توجد مباريات', 'No fixtures')} />}>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-5 min-w-0">
            {byDate.length === 0 && <Card><EmptyState compact title={t('لا توجد مباريات بعد', 'No fixtures yet')} action={<Button onClick={openAdd}>{t('إضافة مباراة', 'Add fixture')}</Button>} /></Card>}
            {byDate.map((date) => (
              <Card key={date}>
                <CardHeader title={d(date, { weekday: 'long', day: 'numeric', month: 'long' })} />
                <DataTable<Fixture>
                  caption={t(`مباريات ${date}`, `Fixtures on ${date}`)}
                  rows={tr.fixtures.filter((f) => f.date === date).sort((a, b) => a.time.localeCompare(b.time))}
                  rowKey={(f) => f.id}
                  mobileTitle={(f) => <p className="text-[14px] font-extrabold">{teamName(f.home)} {t('ضد', 'vs')} {teamName(f.away)}</p>}
                  columns={[
                    { key: 'time', header: t('الوقت', 'Time'), render: (f) => <span className="num font-bold">{f.time}</span> },
                    { key: 'match', header: t('المباراة', 'Match'), mobileHidden: true, render: (f) => <span className="font-bold">{teamName(f.home)} <span className="text-ink-2">{t('ضد', 'vs')}</span> {teamName(f.away)}</span> },
                    { key: 'round', header: t('الدور', 'Round'), render: (f) => tl(f.round) },
                    { key: 'score', header: t('النتيجة', 'Score'), render: (f) => (f.score ? <Badge tone="navy"><span className="num" dir="ltr">{f.score[0]} – {f.score[1]}</span></Badge> : <Badge>{t('لم تُلعب', 'Not played')}</Badge>) },
                    { key: 'act', header: t('إجراء', 'Action'), render: (f) => <Button size="sm" variant="secondary" icon={PenLine} onClick={() => openScore(f)}>{f.score ? t('تعديل', 'Edit') : t('إدخال النتيجة', 'Enter score')}</Button> },
                  ]}
                />
              </Card>
            ))}
          </div>
          <div className="space-y-5">
            {groups.map((g) => {
              const rows = computeStandings(tr, g === 'all' ? undefined : g)
              return (
                <Card key={g}>
                  <CardHeader title={tr.format === 'groups_knockout' ? t(`ترتيب المجموعة ${g}`, `Group ${g} standings`) : t('الترتيب', 'Standings')} />
                  <div className="overflow-x-auto px-2 pb-3">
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
                          <tr key={r.id} className="border-t border-line/70">
                            <th scope="row" className="px-2 py-2 text-start font-bold"><span className="num text-ink-2 me-1">{i + 1}</span>{teamName(r.id)}</th>
                            {[r.p, r.w, r.d, r.l, r.gf - r.ga].map((v, k) => <td key={k} className="px-1.5 py-2 text-center num">{v}</td>)}
                            <td className="px-1.5 py-2 text-center font-extrabold num text-emerald-ink">{r.pts}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )
            })}
          </div>
        </div>
      </ScreenState>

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
    </>
  )
}
