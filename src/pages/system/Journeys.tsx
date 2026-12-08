import { Link } from 'react-router'
import { ArrowRight, CheckCircle2, Circle, ExternalLink, RotateCcw, Route as RouteIcon } from 'lucide-react'
import { useI18n, type L, l } from '../../lib/i18n'
import { JOURNEY_PLAYER_ID, sel, useStore } from '../../lib/store'
import { ROLES, type RoleId } from '../../lib/roles'
import { GROUP_LABEL, SCREENS, type ScreenGroup } from '../../lib/routes'
import type { AppState } from '../../lib/types'
import { SpotlightHero } from '../../components/signature/core'
import { useSwitchRole } from '../../components/layout/prototype'
import { Badge, Button, Card, ProgressBar, cn } from '../../components/ui/primitives'
import { Callout, ConfirmDialog, useToast } from '../../components/ui/feedback'
import { useState } from 'react'

const SEED_VIDEOS = ['v-final', 'v-train', 'v-friendly', 'v-u13', 'v-sahel', 'v-suqoor']

type Step = { n: number; title: L; detail: L; role: RoleId; to: string; done: (s: AppState) => boolean; alt?: { role: RoleId; to: string; label: L } }

const journeyVideo = (s: AppState) => s.videos.find((v) => !SEED_VIDEOS.includes(v.id))
const salman = (s: AppState) => sel.player(s, JOURNEY_PLAYER_ID)
const salmanRequest = (s: AppState) => s.contactRequests.find((r) => r.playerId === JOURNEY_PLAYER_ID)

const STEPS: Step[] = [
  { n: 1, title: l('الأكاديمية تنشئ ملفها', 'Academy creates its profile'), detail: l('معالج من ٤ خطوات: الهوية، الفروع، البرامج، التحقق.', '4-step wizard: identity, branches, programmes, verification.'), role: 'academy_owner', to: '/onboarding/academy', done: (s) => s.onboardingDone },
  { n: 2, title: l('الأكاديمية تنشئ فريقًا', 'Academy creates a team'), detail: l('فريق جديد مع الفئة العمرية والفرع والمدرب.', 'New team with age group, branch and coach.'), role: 'academy_owner', to: '/academy/teams', done: (s) => s.teams.length > 5 },
  { n: 3, title: l('الأكاديمية تدعو لاعبًا', 'Academy invites a player'), detail: l('دعوة سليم مصطفى عبر واتساب مع طلب موافقة لولي الأمر.', 'Invite Selim Mostafa via WhatsApp with a guardian consent request.'), role: 'academy_owner', to: '/academy/invitations', done: (s) => salman(s)?.status !== 'draft' },
  { n: 4, title: l('ولي الأمر يستلم الدعوة ويراجعها', 'Guardian receives & reviews the invitation'), detail: l('رابط الدعوة يوضح ما سيُشارك ولا شيء يُنشر قبل الموافقة.', 'Invitation link explains what is shared; nothing goes public before consent.'), role: 'guardian', to: '/invite', done: (s) => s.invitations.some((i) => i.playerId === JOURNEY_PLAYER_ID && i.status !== 'sent') },
  { n: 5, title: l('ولي الأمر يمنح الموافقات', 'Guardian grants consent'), detail: l('الملف، النشر، والظهور للكشافين — مع تأكيد برمز.', 'Profile, publishing and scout visibility — confirmed with a code.'), role: 'guardian', to: '/guardian/consent', done: (s) => !!salman(s)?.consent.profile },
  { n: 6, title: l('مدير المحتوى يرفع المباراة', 'Media manager uploads a match video'), detail: l('رفع فيديو مباراة لفريق تحت ١٥.', 'Upload a U15 match video.'), role: 'media_manager', to: '/media/upload', done: (s) => !!journeyVideo(s) },
  { n: 7, title: l('محاكاة معالجة الذكاء الاصطناعي', 'AI processing is simulated'), detail: l('تقطيع المشاهد ورصد الأحداث مع شريط تقدم.', 'Scene segmentation and event detection with live progress.'), role: 'media_manager', to: '/media/processing', done: (s) => !!journeyVideo(s) && journeyVideo(s)!.status !== 'processing' },
  { n: 8, title: l('الذكاء الاصطناعي يقترح المقاطع ويحدد اللاعبين', 'AI suggests clips & identifies players'), detail: l('مقاطع مقترحة مع نسبة الثقة واللاعبين المتعرف عليهم.', 'Suggested clips with confidence and identified players.'), role: 'media_manager', to: '/media/processing', done: (s) => !!journeyVideo(s) && s.clips.some((c) => c.videoId === journeyVideo(s)!.id) },
  { n: 9, title: l('المدرب يراجع ويعتمد ويرفض ويعلّق', 'Coach reviews, approves, rejects & annotates'), detail: l('لا يُنشر أي مقطع دون اعتماد بشري.', 'No clip is published without human approval.'), role: 'coach', to: '/coach/clips', done: (s) => ['editing', 'ready', 'published'].includes(journeyVideo(s)?.status ?? '') },
  { n: 10, title: l('بناء الملخص النهائي', 'Media manager builds the final highlight'), detail: l('ترتيب المقاطع المعتمدة واستبعاد من لا يملك موافقة نشر.', 'Order approved clips; players without publishing consent are excluded.'), role: 'media_manager', to: '/media/editor', done: (s) => ['ready', 'published'].includes(journeyVideo(s)?.status ?? '') },
  { n: 11, title: l('النشر على يوتيوب (محاكاة)', 'Highlight published to YouTube (simulated)'), detail: l('اختيار القناة والظهور ثم تأكيد النشر.', 'Choose channel and visibility, then confirm.'), role: 'media_manager', to: '/media/publish', done: (s) => journeyVideo(s)?.status === 'published' },
  { n: 12, title: l('الملخص يظهر في ملف اللاعب', 'Highlight appears on the player profile'), detail: l('ملف سليم العام على موهبينو.', 'Selim’s public MOHIBINO profile.'), role: 'player', to: `/p/${JOURNEY_PLAYER_ID}`, done: (s) => (salman(s)?.videoIds.length ?? 0) > 0, alt: { role: 'player', to: '/player/videos', label: l('فيديوهات اللاعب', 'Player videos') } },
  { n: 13, title: l('الكشّاف يكتشف اللاعب بالبحث', 'Scout discovers the player via search'), detail: l('يظهر فقط بعد موافقة الظهور للكشافين.', 'Only appears after scout-visibility consent.'), role: 'scout', to: '/scout/search?position=W', done: (s) => sel.discoverable(s).some((p) => p.id === JOURNEY_PLAYER_ID) },
  { n: 14, title: l('المقارنة والإضافة لقائمة مختصرة', 'Scout compares & shortlists'), detail: l('مقارنة جنبًا إلى جنب وإضافة لقائمة.', 'Side-by-side comparison and shortlist.'), role: 'scout', to: '/scout/compare', done: (s) => s.compare.includes(JOURNEY_PLAYER_ID) || s.shortlists.some((x) => x.playerIds.includes(JOURNEY_PLAYER_ID)), alt: { role: 'scout', to: '/scout/shortlists', label: l('القوائم المختصرة', 'Shortlists') } },
  { n: 15, title: l('الكشّاف يرسل طلب تواصل', 'Scout submits a contact request'), detail: l('عبر الأكاديمية — دون أي بيانات تواصل خاصة.', 'Via the academy — no private contact details.'), role: 'scout', to: `/scout/contact/${JOURNEY_PLAYER_ID}`, done: (s) => !!salmanRequest(s) },
  { n: 16, title: l('الأكاديمية وولي الأمر يراجعان الطلب', 'Academy & guardian review the request'), detail: l('الأكاديمية تُحيل ثم ولي الأمر يقرر.', 'The academy forwards, then the guardian decides.'), role: 'academy_owner', to: '/academy/requests', done: (s) => !!salmanRequest(s) && salmanRequest(s)!.status !== 'pending_academy', alt: { role: 'guardian', to: '/guardian/activity', label: l('قرار ولي الأمر', 'Guardian decision') } },
  { n: 17, title: l('القبول أو الرفض مع سجل تدقيق', 'Approved or declined with an audit trail'), detail: l('كل قرار مسجل في سجل الحماية والتدقيق.', 'Every decision is recorded in the safeguarding audit log.'), role: 'support', to: '/admin/safeguarding', done: (s) => ['approved', 'declined'].includes(salmanRequest(s)?.status ?? '') },
]

export default function Journeys() {
  const { state, actions } = useStore()
  const { t, tl } = useI18n()
  const switchRole = useSwitchRole()
  const toast = useToast()
  const [confirm, setConfirm] = useState(false)
  const doneCount = STEPS.filter((s) => s.done(state)).length
  const nextStep = STEPS.find((s) => !s.done(state))
  const groups = Object.keys(GROUP_LABEL) as ScreenGroup[]

  return (
    <>
      <SpotlightHero
        compact
        className="mb-6"
        eyebrow={t('من النفق إلى الأضواء', 'From the tunnel to the spotlight')}
        title={t('خريطة رحلات المستخدم', 'User journey map')}
        subtitle={t('الرحلة الأساسية من إنشاء الأكاديمية حتى قرار طلب الكشّاف — كل خطوة قابلة للنقر وتبدّل الدور تلقائيًا (تسجيل دخول محاكى).', 'The primary journey from academy creation to the scout request decision — every step is clickable and switches role automatically (simulated sign-in).')}
        objective={nextStep ? { label: t('الخطوة التالية', 'Next step'), title: `${nextStep.n}. ${tl(nextStep.title)}`, cta: <Button size="sm" icon={RouteIcon} onClick={() => switchRole(nextStep.role, nextStep.to)}>{t('متابعة من الخطوة', 'Continue at step')} {nextStep.n}</Button> } : undefined}
        actions={<Button variant="outline-light" size="sm" icon={RotateCcw} onClick={() => setConfirm(true)}>{t('بدء الرحلة من جديد', 'Restart journey')}</Button>}
      />

      <Card className="mb-6 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-bold text-ink-2">{t('تقدم الرحلة الأساسية', 'Primary journey progress')}</p>
            <p className="text-[24px] font-extrabold num">{doneCount} / {STEPS.length}</p>
          </div>
          <Badge tone={doneCount === STEPS.length ? 'ok' : 'info'}>{doneCount === STEPS.length ? t('مكتملة', 'Complete') : t('قيد التنفيذ', 'In progress')}</Badge>
        </div>
        <ProgressBar value={doneCount} max={STEPS.length} className="mt-3 h-3" label={t('تقدم الرحلة', 'Journey progress')} />
        <div className="mt-4">
          <Callout tone="gold" title={t('اللاعب المستخدم في الرحلة', 'Journey player')}>
            {t('سليم مصطفى (١٥ سنة، جناح، النخبة تحت ١٥) — شخصية وهمية. ولي أمره: مصطفى عبد الحميد.', 'Selim Mostafa (15, winger, Nokhba U15) — a fictional persona. Guardian: Mostafa Abdelhamid.')}
          </Callout>
        </div>
      </Card>

      <ol className="relative grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {STEPS.map((s) => {
          const done = s.done(state)
          const isNext = nextStep?.n === s.n
          return (
            <li key={s.n}>
              <Card as="div" className={cn('flex h-full flex-col p-4', isNext && 'ring-2 ring-emerald')}>
                <div className="flex items-start gap-3">
                  <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl text-[15px] font-extrabold num', done ? 'bg-emerald text-navy' : isNext ? 'bg-navy text-white' : 'bg-canvas text-ink-2 border border-line')}>{s.n}</span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[15px] font-extrabold leading-snug">{tl(s.title)}</h2>
                    <p className="mt-1 text-[13px] text-ink-2">{tl(s.detail)}</p>
                  </div>
                  {done ? <CheckCircle2 className="size-5 shrink-0 text-success" aria-label={t('مكتملة', 'Done')} /> : <Circle className="size-5 shrink-0 text-line" aria-label={t('لم تكتمل', 'Not done')} />}
                </div>
                <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                  <Badge tone="navy">{tl(ROLES[s.role].label)}</Badge>
                  <code className="rounded bg-canvas px-1.5 py-0.5 text-[11.5px] text-ink-2" dir="ltr">#{s.to}</code>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" variant={isNext ? 'primary' : 'secondary'} iconEnd={ArrowRight} onClick={() => switchRole(s.role, s.to)}>
                    {t('افتح الشاشة', 'Open screen')}
                  </Button>
                  {s.alt && (
                    <Button size="sm" variant="ghost" onClick={() => switchRole(s.alt!.role, s.alt!.to)}>
                      {tl(s.alt.label)}
                    </Button>
                  )}
                </div>
              </Card>
            </li>
          )
        })}
      </ol>

      <section className="mt-12" aria-labelledby="inv">
        <h2 id="inv" className="text-[20px] font-extrabold">{t('جرد الشاشات', 'Screen inventory')} <span className="text-ink-2 num">({SCREENS.length})</span></h2>
        <p className="mt-1 text-[14px] text-ink-2">{t('كل شاشة مع رابط مباشر بدور مناسب.', 'Every screen with a direct link under a suitable role.')}</p>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((g) => {
            const items = SCREENS.filter((s) => s.group === g)
            if (!items.length) return null
            return (
              <Card key={g} className="p-4">
                <h3 className="text-[15px] font-extrabold">{tl(GROUP_LABEL[g])}</h3>
                <ul className="mt-3 space-y-1">
                  {items.map((s) => (
                    <li key={s.n}>
                      {s.role ? (
                        <button type="button" onClick={() => switchRole(s.role!, s.sample)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-start text-[13.5px] hover:bg-surface-2">
                          <span className="w-6 shrink-0 text-[12px] font-bold text-ink-2 num">{s.n}</span>
                          <span className="flex-1 font-semibold">{tl(s.title)}</span>
                          <ExternalLink className="size-3.5 text-ink-2" aria-hidden />
                        </button>
                      ) : (
                        <Link to={s.sample} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13.5px] hover:bg-surface-2">
                          <span className="w-6 shrink-0 text-[12px] font-bold text-ink-2 num">{s.n}</span>
                          <span className="flex-1 font-semibold">{tl(s.title)}</span>
                          <ExternalLink className="size-3.5 text-ink-2" aria-hidden />
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </Card>
            )
          })}
        </div>
      </section>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          actions.reset()
          toast({ title: t('تمت إعادة ضبط البيانات — ابدأ من الخطوة ١', 'Data reset — start from step 1'), tone: 'info' })
        }}
        title={t('بدء الرحلة من جديد؟', 'Restart the journey?')}
        body={t('ستتم إعادة البيانات التجريبية إلى حالتها الأصلية.', 'Demo data will be restored to its original state.')}
        confirmLabel={t('إعادة الضبط', 'Reset')}
        tone="danger"
      />
    </>
  )
}
