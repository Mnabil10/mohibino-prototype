import { useState, type ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { ROLE_LIST, type RoleId } from '../../lib/roles'
import { POSITION_LABEL } from '../../lib/seed'
import { developmentLevel, matchdayFor, playerMissions, scoutingReadiness, weeklyMomentum, ATTR_LABEL } from '../../lib/experience'
import type { Attributes } from '../../lib/types'
import { Button, Chip, cn } from '../../components/ui/primitives'
import { JerseyBadge, JourneyRail, MatchdayTimeline, MissionCard, MomentumRing, ProgressStory, SpotlightHero, type SigStatus } from '../../components/signature/core'
import { HighlightReel, ScoutLens, TalentPassport } from '../../components/signature/talent'
import { useSpotlightMoment } from '../../components/signature/moment'
import { ActionDock } from '../../components/layout/command'

/** Signature component gallery: every component in every state, per role light. */
export default function SignatureGallery() {
  const { state } = useStore()
  const { t, tl, n } = useI18n()
  const { celebrate } = useSpotlightMoment()
  const [status, setStatus] = useState<SigStatus>('ready')
  const [role, setRole] = useState<RoleId>('player')
  const [still, setStill] = useState(false)
  const [theme, setTheme] = useState<'night' | 'day'>('night')
  const p = state.players.find((x) => x.id === 'p-yousef')!
  const academy = state.academies.find((a) => a.id === p.academyId)
  const team = state.teams.find((x) => x.id === p.teamId)
  const video = state.videos.find((v) => v.id === 'v-final')!
  const clips = state.clips.filter((c) => video.highlightClipIds.includes(c.id))
  const byId = Object.fromEntries(state.players.map((x) => [x.id, x]))
  const level = developmentLevel(p)
  const momentum = weeklyMomentum(state, p)
  const mission = playerMissions(state, state.players.find((x) => x.id === 'p-salman')!)
  const block = (title: string, note: string, node: ReactNode) => (
    <div className="space-y-2">
      <div>
        <h3 className="text-[15px] font-extrabold">{title}</h3>
        <p className="text-[12.5px] text-ink-2">{note}</p>
      </div>
      {node}
    </div>
  )

  return (
    <div data-role={role} data-theme={theme} className={cn('space-y-8 rounded-[28px] bg-canvas p-3 text-ink sm:p-4', still && 'reduce-motion')}>
      <div className="panel flex flex-wrap items-center gap-4 p-4">
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">{t('حالة المكوّنات', 'Component state')}</legend>
          <span className="text-[12px] font-bold text-ink-2">{t('الحالة', 'State')}</span>
          {(['ready', 'loading', 'empty', 'error'] as SigStatus[]).map((s) => (
            <Chip key={s} selected={status === s} onClick={() => setStatus(s)}>{{ ready: t('جاهز', 'Ready'), loading: t('تحميل', 'Loading'), empty: t('فارغ', 'Empty'), error: t('خطأ', 'Error') }[s]}</Chip>
          ))}
        </fieldset>
        <label className="flex items-center gap-2 text-[12px] font-bold text-ink-2">
          {t('ضوء الدور', 'Role light')}
          <select value={role} onChange={(e) => setRole(e.target.value as RoleId)} className="h-9 rounded-lg border border-line bg-surface-2 px-2 text-[13px] text-ink">
            {ROLE_LIST.map((r) => <option key={r.id} value={r.id}>{tl(r.label)}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-[12px] font-bold text-ink-2">
          {t('السمة', 'Theme')}
          <select value={theme} onChange={(e) => setTheme(e.target.value as 'night' | 'day')} className="h-9 rounded-lg border border-line bg-surface-2 px-2 text-[13px] text-ink">
            <option value="night">{t('ليلي سينمائي', 'Night — cinematic')}</option>
            <option value="day">{t('نهاري هادئ', 'Day — calm')}</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-[12px] font-bold text-ink-2">
          <input type="checkbox" checked={still} onChange={(e) => setStill(e.target.checked)} className="size-4 accent-emerald" />
          {t('محاكاة تقليل الحركة', 'Simulate reduced motion')}
        </label>
        <Button size="sm" icon={Sparkles} className="ms-auto" onClick={() => celebrate({ id: 'gallery', kind: 'achievement', eyebrow: t('إنجاز جديد', 'New achievement'), title: t('أفضل لاعب في الجولة ٧', 'Player of Matchday 7'), body: t('اختاره الجهاز الفني بعد مراجعة لقطات المباراة.', 'Chosen by the coaching staff after reviewing the match clips.'), stat: { value: 3, label: t('أهداف حاسمة', 'decisive goals') }, identity: { name: tl(p.name), jersey: p.jersey, hue: p.hue, caption: tl(POSITION_LABEL[p.position]) } })}>
          {t('تشغيل لحظة الأضواء', 'Play Spotlight Moment')}
        </Button>
      </div>

      {block('1 · Spotlight Hero', t('تعريف بالدور أو اللاعب مع الهدف الحالي.', 'Role or player introduction with the current objective.'),
        <SpotlightHero headingLevel={2} status={status} identity={<JerseyBadge number={p.jersey} name={p.name.en} hue={p.hue} />} eyebrow={t('مركز المسيرة', 'Career Command Center')} title={tl(p.name)} subtitle={tl(level.level.meaning)} objective={{ label: t('هدفك الحالي', 'Current objective'), title: level.next ? tl(level.next.name) : tl(level.level.name) }} stats={[{ label: t('المستوى', 'Level'), value: tl(level.level.name) }, { label: t('التقييم', 'Rating'), value: n(level.rating), hint: t('منذ بداية الموسم', 'since season start') }]} aside={<MomentumRing status={status} score={momentum.score} delta={momentum.delta} segments={momentum.segments} size={150} showLegend={false} onDark />} />,
      )}
      <div className="grid gap-8 lg:grid-cols-2">
        {block('2 · Journey Rail', t('مراحل مكتملة وحالية وقادمة.', 'Completed, current and upcoming stages.'),
          <div className="panel p-4"><JourneyRail status={status} label="demo" stages={[{ id: '1', label: t('الملف', 'Profile'), state: 'done' }, { id: '2', label: t('الموافقة', 'Consent'), state: 'done' }, { id: '3', label: t('التقييم', 'Assessment'), state: 'current' }, { id: '4', label: t('اللقطة', 'Highlight'), state: 'upcoming', locked: true }, { id: '5', label: t('الاكتشاف', 'Discovery'), state: 'upcoming' }]} /></div>)}
        {block('5 · Momentum Ring', t('إشارة أسبوعية من نشاط كروي حقيقي.', 'Weekly signal from real football activity.'),
          <div className="panel p-4"><MomentumRing status={status} score={momentum.score} delta={momentum.delta} segments={momentum.segments} size={140} /></div>)}
        {block('6 · Mission Card', t('الخطوة التالية مع السبب والمكسب والنتيجة.', 'Next step with why, reward and outcome.'),
          <div className="grid gap-3 sm:grid-cols-2">{mission.slice(0, 2).map((m, i) => <MissionCard key={m.id} mission={m} primary={i === 0} status={status} onAction={() => {}} />)}</div>)}
        {block('10 · Matchday Timeline', t('المواعيد القادمة مع «التالي».', 'Upcoming schedule with “Next up”.'),
          <div className="panel p-4"><MatchdayTimeline status={status} items={matchdayFor(state, p.teamId)} limit={4} /></div>)}
        {block('8 · Progress Story', t('كيف تغيّر اللاعب عبر الزمن.', 'How the player changed over time.'),
          <div className="panel p-4"><ProgressStory status={status} from={{ label: t('البداية', 'Start'), value: n(Math.round((level.rating - level.seasonGain) * 10) / 10) }} to={{ label: t('الآن', 'Now'), value: n(level.rating) }} chapters={p.development.map((e) => ({ id: e.id, date: e.date, title: tl(e.title), note: tl(e.note), deltas: Object.entries(e.delta).map(([k, v]) => ({ label: tl(ATTR_LABEL[k as keyof Attributes]), value: v ?? 0 })) }))} /></div>)}
        {block('12 · Action Dock', t('شريط الإجراءات على الجوال مع الإجراء الأساسي للدور.', 'Mobile dock with the role’s primary action.'),
          <div className="panel relative h-36 overflow-hidden p-4 [&_nav]:absolute [&_nav]:!flex [&_nav]:!bottom-0"><p className="text-[12.5px] text-ink-2">{t('يظهر أسفل الشاشة تحت ١٠٢٤ بكسل.', 'Shown at the bottom below 1024 px.')}</p><ActionDock onMore={() => {}} /></div>)}
      </div>
      {block('3 · Talent Passport', t('هوية حيّة تجمع المهارات والأدلة والتقييم.', 'A living identity of skills, evidence and assessments.'),
        <TalentPassport status={status} state={state} player={p} academy={academy} team={team} readiness={scoutingReadiness(state, p).score} />)}
      {block('4 · Highlight Reel', t('سرد مرئي للحظات الموسومة مع السياق.', 'Video storytelling with tagged moments and context.'),
        <HighlightReel status={status} video={video} clips={clips} playersById={byId} focusPlayerId={p.id} />)}
      {block('7 · Scout Lens', t('مقارنة احترافية وفحص الأدلة.', 'Professional comparison and evidence inspection.'),
        <ScoutLens status={status} state={state} players={state.players.filter((x) => ['p-yousef', 'p-ziyad', 'p-mishal'].includes(x.id))} />)}
      <p className="text-[12.5px] text-ink-2">{t('٩ · لحظة الأضواء — زر «تشغيل لحظة الأضواء» أعلاه. ١١ · شريط الأوامر — أعلى كل شاشات الأدوار (Ctrl K).', '9 · Spotlight Moment — use “Play Spotlight Moment” above. 11 · Command Bar — top of every role screen (Ctrl K).')}</p>
    </div>
  )
}
