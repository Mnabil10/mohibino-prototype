import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { ArrowRight, Download, UserPlus, Users } from 'lucide-react'
import { Breadcrumbs } from '../../components/layout/shell'
import { Avatar, Button, LinkButton, MultiSelect, SearchInput, Select } from '../../components/ui/primitives'
import { EmptyState, useToast } from '../../components/ui/feedback'
import { SigFrame, SpotlightHero, StageGate, useSigStatus } from '../../components/signature/core'
import { developmentLevel, familyMonth } from '../../lib/experience'
import { DataTable, Pagination } from '../../components/ui/data'
import { ConsentBadges, PlayerStatusBadge, VisibilityBadge } from '../../components/ui/domain'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import type { Player, Position } from '../../lib/types'

const PER_PAGE = 8

export default function PlayersPage() {
  const { state } = useStore()
  const { t, tl, n } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
  const sig = useSigStatus()
  const acadId = sel.currentAcademyId(state)
  const teams = state.teams.filter((x) => x.academyId === acadId)
  const [q, setQ] = useState('')
  const [team, setTeam] = useState('all')
  const [positions, setPositions] = useState<string[]>([])
  const [status, setStatus] = useState('all')
  const [consent, setConsent] = useState('all')
  const [page, setPage] = useState(1)

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase()
    return state.players.filter((p) => {
      if (p.academyId !== acadId) return false
      if (query && !(p.name.ar.includes(query) || p.name.en.toLowerCase().includes(query))) return false
      if (team !== 'all' && p.teamId !== team) return false
      if (positions.length && !positions.includes(p.position)) return false
      if (status !== 'all' && p.status !== status) return false
      if (consent === 'complete' && !(p.consent.profile && p.consent.publishing && p.consent.scoutVisibility)) return false
      if (consent === 'missing' && p.consent.profile && p.consent.publishing && p.consent.scoutVisibility) return false
      return true
    })
  }, [state.players, acadId, q, team, positions, status, consent])

  const pageCount = Math.max(1, Math.ceil(rows.length / PER_PAGE))
  const current = Math.min(page, pageCount)
  const visible = rows.slice((current - 1) * PER_PAGE, current * PER_PAGE)
  const reset = (fn: () => void) => {
    fn()
    setPage(1)
  }

  const academyPlayers = state.players.filter((p) => p.academyId === acadId)
  const consented = academyPlayers.filter((p) => p.consent.profile)
  const awaiting = academyPlayers.filter((p) => p.status === 'draft' || p.status === 'invited').length
  // The family's month: what consented families have received this month (clips, notes, drills, report).
  const monthAvg = consented.length ? Math.round(consented.reduce((sum, p) => sum + familyMonth(state, p).score, 0) / consented.length) : 0
  const clearFilters = () => reset(() => { setQ(''); setTeam('all'); setPositions([]); setStatus('all'); setConsent('all') })

  return (
    <StageGate requiredRoles={['academy_owner', 'ops_manager']}>
      <div className="space-y-6">
        <Breadcrumbs items={[{ label: t('الأكاديمية', 'Academy'), to: '/academy' }, { label: t('اللاعبون', 'Players') }]} />
        <SpotlightHero
          compact
          status={sig}
          eyebrow={t('دليل المواهب', 'Talent directory')}
          title={t('دليل اللاعبين', 'Players directory')}
          subtitle={t(`${n(rows.length)} لاعب مطابق في الأكاديمية`, `${n(rows.length)} matching players in the academy`)}
          objective={awaiting ? { label: t('خطوتك التالية', 'Your next step'), title: t(`${n(awaiting)} لاعبين بانتظار دعوة أو موافقة الأسرة`, `${awaiting} players await an invitation or family consent`), cta: <LinkButton to="/academy/invitations" size="sm" variant="outline-light" iconEnd={ArrowRight}>{t('متابعة الموافقات', 'Track consent')}</LinkButton> } : undefined}
          stats={[
            { label: t('اللاعبون', 'Players'), value: n(academyPlayers.length), hint: t('في كل الفرق', 'across all squads') },
            { label: t('وافقت أسرهم', 'Families consented'), value: n(consented.length), hint: t('على ملف التطور', 'to the development profile') },
            { label: t('شهر الأسرة', 'Family’s month'), value: `${n(monthAvg)}%`, hint: t('ما وصل للأسر المُوافِقة هذا الشهر', 'what consented families got this month') },
          ]}
          actions={
            <>
              <LinkButton to="/academy/invitations" size="sm" icon={UserPlus}>{t('دعوة لاعب', 'Invite player')}</LinkButton>
              <Button size="sm" variant="outline-light" icon={Download} onClick={() => toast({ title: t('تصدير CSV — محاكاة', 'CSV export — simulated'), body: t('لا يتم إنشاء ملف فعلي في النموذج الأولي.', 'No real file is generated in the prototype.'), tone: 'info' })}>{t('تصدير', 'Export')}</Button>
            </>
          }
        />

        <section className="panel p-4" aria-label={t('تصفية اللاعبين', 'Filter players')}>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <SearchInput className="xl:col-span-1 md:col-span-2" label={t('بحث بالاسم', 'Search by name')} placeholder={t('ابحث باسم اللاعب…', 'Search player name…')} value={q} onChange={(v) => reset(() => setQ(v))} />
            <Select aria-label={t('الفريق', 'Team')} value={team} onChange={(e) => reset(() => setTeam(e.target.value))} options={[{ value: 'all', label: t('كل الفرق', 'All teams') }, ...teams.map((x) => ({ value: x.id, label: tl(x.name) }))]} />
            <MultiSelect label={t('المركز', 'Position')} value={positions} onChange={(v) => reset(() => setPositions(v))} options={(Object.keys(POSITION_LABEL) as Position[]).map((k) => ({ value: k, label: tl(POSITION_LABEL[k]) }))} />
            <Select aria-label={t('الحالة', 'Status')} value={status} onChange={(e) => reset(() => setStatus(e.target.value))} options={[{ value: 'all', label: t('كل الحالات', 'All statuses') }, { value: 'active', label: t('نشط', 'Active') }, { value: 'invited', label: t('بانتظار الموافقة', 'Awaiting consent') }, { value: 'draft', label: t('مسودة', 'Draft') }, { value: 'paused', label: t('موقوف', 'Paused') }]} />
            <Select aria-label={t('الموافقات', 'Consent')} value={consent} onChange={(e) => reset(() => setConsent(e.target.value))} options={[{ value: 'all', label: t('كل الموافقات', 'Any consent') }, { value: 'complete', label: t('موافقة كاملة', 'Full consent') }, { value: 'missing', label: t('موافقة ناقصة', 'Missing consent') }]} />
          </div>
        </section>

        <section className="panel" aria-label={t('قائمة اللاعبين', 'Players list')}>
          <SigFrame status={sig} skeleton={<div className="space-y-2 p-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-12 rounded-xl" />)}</div>} empty={{ icon: Users, title: t('لا يوجد لاعبون بعد', 'No players yet'), body: t('ادعُ أول لاعب وأسرته — يبدأ ملفه كمسودة خاصة حتى تمنح الأسرة الموافقة.', 'Invite the first player and family — the profile starts as a private draft until the family consents.'), action: <LinkButton to="/academy/invitations" icon={UserPlus}>{t('دعوة لاعب', 'Invite player')}</LinkButton> }}>
            {visible.length === 0 ? (
              <EmptyState title={t('لا نتائج مطابقة', 'No matching players')} body={t('جرّب تعديل عوامل التصفية.', 'Try adjusting the filters.')} action={<Button variant="secondary" onClick={clearFilters}>{t('مسح الفلاتر', 'Clear filters')}</Button>} />
            ) : (
              <DataTable<Player>
                caption={t('قائمة اللاعبين', 'Players list')}
                rows={visible}
                rowKey={(r) => r.id}
                onRowClick={(r) => navigate(`/academy/players/${r.id}`)}
                mobileTitle={(r) => <div className="flex items-center gap-2"><Avatar name={r.name.en} hue={r.hue} size={36} /><b>{tl(r.name)}</b></div>}
                columns={[
                  { key: 'name', header: t('اللاعب', 'Player'), mobileHidden: true, render: (r) => <span className="flex items-center gap-2"><Avatar name={r.name.en} hue={r.hue} size={34} /><span><b className="block">{tl(r.name)}</b><span className="text-[12px] text-ink-2 num">#{r.jersey} · {tl(POSITION_LABEL[r.position])}</span></span></span> },
                  { key: 'team', header: t('الفريق', 'Team'), render: (r) => tl(sel.team(state, r.teamId)?.name) },
                  { key: 'level', header: t('مستوى التطور', 'Development level'), render: (r) => <span className="font-bold text-emerald-ink">{tl(developmentLevel(r).level.name)}</span> },
                  { key: 'month', header: t('شهر الأسرة', 'Family’s month'), render: (r) => { const sc = familyMonth(state, r).score; return <span className="flex items-center gap-2"><span className="h-1.5 w-16 overflow-hidden rounded-full bg-inset" aria-hidden><span className="block h-full rounded-full bg-gradient-to-r from-emerald to-gold rtl:bg-gradient-to-l" style={{ width: `${sc}%` }} /></span><span className="num text-[12.5px] font-bold">{n(sc)}%</span></span> } },
                  { key: 'status', header: t('الحالة', 'Status'), render: (r) => <PlayerStatusBadge status={r.status} /> },
                  { key: 'consent', header: t('الموافقات', 'Consent'), render: (r) => <ConsentBadges player={r} /> },
                  { key: 'vis', header: t('الظهور', 'Visibility'), render: (r) => <VisibilityBadge v={r.visibility} /> },
                ]}
              />
            )}
            <Pagination page={current} pageCount={pageCount} onChange={setPage} />
          </SigFrame>
        </section>
      </div>
    </StageGate>
  )
}
