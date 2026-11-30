import { useState, type ReactNode } from 'react'
import { Bell, Check, Plus, Search, Settings, ShieldCheck, Sparkles, Star, Trash2, Upload, Users, Video, Eye, Megaphone } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { PageHeader, Breadcrumbs } from '../../components/layout/shell'
import SignatureGallery from './SignatureGallery'
import {
  Avatar, Badge, Button, Card, CardHeader, Checkbox, Chip, DateField, Field, IconButton, Input, Logo, LogoLockup, LogoMark, MultiSelect, OtpInput, PasswordInput,
  ProgressBar, RadioGroup, SearchInput, Select, SimTag, Stepper, Tabs, Textarea, Toggle,
} from '../../components/ui/primitives'
import { Callout, ConfirmDialog, Drawer, EmptyState, ErrorState, LoadingSkeleton, Modal, PermissionDenied, useToast } from '../../components/ui/feedback'
import { AttributeBars, BarChart, DataTable, Pagination, ProgressCard, RadarChart, StatCard, Timeline } from '../../components/ui/data'
import {
  AcademyCard, AiProgress, ComparisonTable, ConsentCard, ContactStatusBadge, FileUpload, NotificationItem, PlayerCard, PlayerStatusBadge, VideoCard, VideoStatusBadge, VideoTimeline, VisibilityBadge,
} from '../../components/ui/domain'

const COLORS: { name: string; token: string; hex: string; text?: string }[] = [
  { name: 'Midnight Navy', token: 'navy', hex: '#061A3A', text: 'white' },
  { name: 'Emerald', token: 'emerald', hex: '#00D46A' },
  { name: 'Electric Cyan', token: 'cyan', hex: '#00AEEF' },
  { name: 'Gold Spark', token: 'gold', hex: '#FFB800' },
  { name: 'Night', token: 'night', hex: '#020A1A', text: 'white' },
  { name: 'Canvas', token: 'canvas', hex: '#04102A', text: 'white' },
  { name: 'Surface', token: 'surface', hex: '#0A1D3F', text: 'white' },
  { name: 'Surface 2', token: 'surface-2', hex: '#0F2650', text: 'white' },
  { name: 'Surface 3', token: 'surface-3', hex: '#16315F', text: 'white' },
  { name: 'Main Text', token: 'ink', hex: '#EDF3FB' },
  { name: 'Secondary Text', token: 'ink-2', hex: '#9FB3CF' },
  { name: 'Border', token: 'line', hex: '#1D3866', text: 'white' },
  { name: 'Success', token: 'success', hex: '#22C55E' },
  { name: 'Warning', token: 'warning', hex: '#F59E0B' },
  { name: 'Error', token: 'error', hex: '#EF4444', text: 'white' },
  { name: 'Emerald ink (text on dark)', token: 'emerald-ink', hex: '#3FE895' },
  { name: 'Cyan ink (text on dark)', token: 'cyan-ink', hex: '#5CCCF6' },
  { name: 'Gold ink (text on dark)', token: 'gold-ink', hex: '#FFCC4D' },
]

function Section({ id, title, children, note }: { id: string; title: string; children: ReactNode; note?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-32">
      <h2 id={`${id}-h`} className="text-[19px] font-extrabold">{title}</h2>
      {note && <p className="mt-1 text-[13.5px] text-ink-2">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

export default function DesignSystem() {
  const { t, tl } = useI18n()
  const { state } = useStore()
  const toast = useToast()
  const [tab, setTab] = useState<'a' | 'b' | 'c'>('a')
  const [check, setCheck] = useState(true)
  const [radio, setRadio] = useState<'public' | 'scouts' | 'private'>('scouts')
  const [toggle, setToggle] = useState(true)
  const [otp, setOtp] = useState('12')
  const [multi, setMulti] = useState<string[]>(['W'])
  const [q, setQ] = useState('')
  const [chips, setChips] = useState<string[]>(['u15'])
  const [modal, setModal] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [consent, setConsent] = useState(true)
  const [page, setPage] = useState(1)
  const [progress, setProgress] = useState(62)
  const [selClip, setSelClip] = useState<string>()
  const player = state.players.find((p) => p.id === 'p-yousef')!
  const video = state.videos.find((v) => v.id === 'v-final')!
  const clips = state.clips.filter((c) => c.videoId === 'v-friendly')

  const nav = [
    ['signature', t('المكوّنات المميزة', 'Signature')], ['brand', t('الهوية', 'Brand')], ['colors', t('الألوان', 'Colours')], ['type', t('الخطوط', 'Typography')], ['buttons', t('الأزرار', 'Buttons')], ['forms', t('النماذج', 'Forms')],
    ['nav', t('التنقل', 'Navigation')], ['badges', t('الشارات', 'Badges')], ['cards', t('البطاقات', 'Cards')], ['data', t('البيانات', 'Data')], ['states', t('الحالات', 'States')],
    ['overlays', t('النوافذ', 'Overlays')], ['video', t('الفيديو والذكاء الاصطناعي', 'Video & AI')],
  ]

  return (
    <>
      <PageHeader
        title={t('نظام تجربة موهبينو', 'Mohibino experience system')}
        subtitle={t('الرموز والمكونات القابلة لإعادة الاستخدام التي بُنيت بها كل شاشات النموذج. جميع الأمثلة تفاعلية وتعمل بالعربية (RTL) والإنجليزية (LTR).', 'Tokens and reusable components every prototype screen is built from. All examples are interactive and work in Arabic (RTL) and English (LTR).')}
        crumbs={[{ label: t('الرئيسية', 'Home'), to: '/' }, { label: t('نظام التصميم', 'Design system') }]}
      />
      <nav aria-label={t('أقسام نظام التصميم', 'Design system sections')} className="sticky top-[calc(var(--tb)+64px)] z-30 -mx-4 mb-8 overflow-x-auto bg-canvas/95 px-4 py-2 backdrop-blur scrollbar-thin">
        <ul className="flex gap-2">
          {nav.map(([id, label]) => (
            <li key={id}>
              <button type="button" onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })} className="whitespace-nowrap rounded-full border border-line bg-surface px-3 py-1.5 text-[13px] font-bold hover:border-line-strong">
                {label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-14">
        <Section id="signature" title={t('المكوّنات المميزة لموهبينو', 'Mohibino signature components')} note={t('كل مكوّن بكل حالاته: جاهز، تحميل، فارغ، خطأ، وتقليل الحركة — وبضوء كل دور.', 'Every component in every state — ready, loading, empty, error, reduced motion — under each role light.')}>
          <SignatureGallery />
        </Section>
        <Section id="brand" title={t('الهوية البصرية', 'Brand')} note={t('الشعار المعتمد فقط: أيقونة التطبيق والشعار الثنائي اللغة من public/brand. الشعار الكامل للأسطح الفاتحة، والأيقونة مع الاسم للأسطح الداكنة.', 'Approved assets only: the app icon and the bilingual primary lockup from public/brand. Full lockup on light surfaces; icon with the name on dark surfaces.')}>
          <div className="grid gap-4 md:grid-cols-3">
            <div data-theme="day" className="grid place-items-center rounded-[var(--radius-card)] border border-line bg-white p-8"><LogoLockup height={64} /></div>
            <Card className="grid place-items-center bg-navy p-8"><Logo inverted /></Card>
            <Card className="flex items-center justify-center gap-6 p-8">
              <LogoMark size={64} />
              <LogoMark size={40} />
              <LogoMark size={24} />
            </Card>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Card className="p-5">
              <p className="text-[12px] font-bold text-ink-2">{t('الاسم والشعار', 'Name & tagline')}</p>
              <p className="mt-2 font-en text-[22px] font-extrabold tracking-[0.08em]">MOHIBINO <span className="font-ar tracking-normal text-emerald-ink">| موهبينو</span></p>
              <p className="mt-1 font-en text-[15px] font-semibold">Every Talent Deserves a Stage</p>
              <p className="font-ar text-[15px] font-semibold">كل موهبة تستحق فرصة للظهور</p>
            </Card>
            <Card className="p-5">
              <p className="text-[12px] font-bold text-ink-2">{t('الوصف في مرحلة الإطلاق', 'Launch-stage descriptor')}</p>
              <p className="mt-2 font-en text-[15px] font-bold">Sports Talent Network</p>
              <p className="font-ar text-[15px] font-bold">منصة اكتشاف وتطوير المواهب الرياضية</p>
              <p className="mt-2 text-[13px] text-ink-2">{t('النبرة: موثوقة، احترافية، نشيطة وحديثة — ليست لعبة.', 'Tone: trustworthy, professional, energetic and modern — not a game.')}</p>
            </Card>
          </div>
        </Section>

        <Section id="colors" title={t('الألوان', 'Colour tokens')} note={t('معرّفة في src/index.css داخل @theme وتُستخدم كأصناف Tailwind مثل bg-navy وtext-emerald-ink.', 'Defined in src/index.css under @theme and used as Tailwind classes such as bg-navy and text-emerald-ink.')}>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
            {COLORS.map((c) => (
              <li key={c.token} className="overflow-hidden rounded-2xl border border-line bg-surface">
                <div className="h-16" style={{ background: c.hex }} />
                <div className="p-2.5">
                  <p className="text-[12.5px] font-bold leading-tight">{c.name}</p>
                  <p className="text-[11.5px] text-ink-2" dir="ltr">{c.token} · {c.hex}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <Callout tone="info">{t('الأخضر والسماوي يُستخدمان كخلفيات؛ للنصوص على الأبيض نستخدم درجات emerald-ink وcyan-ink لتحقيق تباين AA.', 'Emerald and cyan are used as fills; text on white uses emerald-ink and cyan-ink to meet AA contrast.')}</Callout>
          </div>
        </Section>

        <Section id="type" title={t('الخطوط', 'Typography')} note={t('Cairo للعربية (الافتراضي) وInter للإنجليزية، محمّلة محليًا عبر Fontsource.', 'Cairo for Arabic (default) and Inter for English, self-hosted via Fontsource.')}>
          <Card className="divide-y divide-line">
            {[
              ['Display 34/800', 'text-[34px] font-extrabold', t('كل موهبة تستحق فرصة للظهور', 'Every Talent Deserves a Stage')],
              ['H1 26/800', 'text-[26px] font-extrabold', t('لوحة الأكاديمية', 'Academy dashboard')],
              ['H2 18/800', 'text-[18px] font-extrabold', t('طلبات الموافقة', 'Consent requests')],
              ['Body 14/400', 'text-[14px]', t('يتم التواصل مع اللاعبين القاصرين عبر الأكاديمية وولي الأمر فقط.', 'Minors are only contacted through the academy and guardian.')],
              ['Caption 12/600', 'text-[12px] font-semibold text-ink-2', t('آخر تحديث قبل ٣ دقائق', 'Updated 3 minutes ago')],
            ].map(([k, cls, txt]) => (
              <div key={k} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-baseline sm:gap-6">
                <span className="w-36 shrink-0 text-[12px] font-bold text-ink-2" dir="ltr">{k}</span>
                <span className={cls}>{txt}</span>
              </div>
            ))}
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              <p className="font-ar text-[18px]">Cairo — أبجد هوز حطي كلمن ٠١٢٣٤٥٦٧٨٩ / 0123456789</p>
              <p className="font-en text-[18px]">Inter — The quick brown fox 0123456789</p>
            </div>
          </Card>
        </Section>

        <Section id="buttons" title={t('الأزرار', 'Buttons')}>
          <Card className="flex flex-wrap items-center gap-3 p-5">
            <Button onClick={() => toast({ title: t('زر أساسي', 'Primary button') })}>{t('أساسي', 'Primary')}</Button>
            <Button variant="secondary" onClick={() => toast({ title: t('زر ثانوي', 'Secondary button'), tone: 'info' })}>{t('ثانوي', 'Secondary')}</Button>
            <Button variant="ghost" onClick={() => toast({ title: 'Ghost', tone: 'info' })}>{t('شفاف', 'Ghost')}</Button>
            <Button variant="danger" icon={Trash2} onClick={() => setConfirm(true)}>{t('حذف', 'Delete')}</Button>
            <Button variant="dark" icon={Plus} onClick={() => toast({ title: 'Dark', tone: 'info' })}>{t('داكن', 'Dark')}</Button>
            <Button variant="gold" icon={Star} onClick={() => toast({ title: 'Gold', tone: 'info' })}>{t('ذهبي', 'Gold')}</Button>
            <Button loading>{t('جارٍ الحفظ', 'Saving')}</Button>
            <Button disabled>{t('معطل', 'Disabled')}</Button>
            <Button size="sm" onClick={() => toast({ title: 'Small' })}>{t('صغير', 'Small')}</Button>
            <Button size="lg" onClick={() => toast({ title: 'Large' })}>{t('كبير', 'Large')}</Button>
            <IconButton label={t('الإعدادات', 'Settings')} icon={Settings} variant="secondary" onClick={() => toast({ title: t('زر أيقونة', 'Icon button'), tone: 'info' })} />
            <IconButton label={t('الإشعارات', 'Notifications')} icon={Bell} variant="secondary" badge={3} onClick={() => toast({ title: t('زر أيقونة مع عداد', 'Icon button with count'), tone: 'info' })} />
          </Card>
        </Section>

        <Section id="forms" title={t('عناصر النماذج', 'Form controls')}>
          <Card className="grid gap-5 p-5 md:grid-cols-2">
            <Field label={t('حقل نصي', 'Text input')} htmlFor="ds-in" hint={t('تلميح مساعد', 'Helper hint')}><Input id="ds-in" placeholder={t('اسم الأكاديمية', 'Academy name')} /></Field>
            <Field label={t('حقل مع خطأ', 'Input with error')} htmlFor="ds-err" error={t('هذا الحقل مطلوب', 'This field is required')} required><Input id="ds-err" aria-invalid="true" /></Field>
            <Field label={t('كلمة المرور', 'Password')} htmlFor="ds-pw"><PasswordInput id="ds-pw" defaultValue="mohibino-demo" /></Field>
            <Field label={t('البحث', 'Search')}><SearchInput label={t('بحث', 'Search')} value={q} onChange={setQ} placeholder={t('ابحث عن لاعب', 'Search a player')} /></Field>
            <Field label={t('قائمة منسدلة', 'Select')} htmlFor="ds-sel"><Select id="ds-sel" options={[{ value: 'u15', label: 'U15' }, { value: 'u17', label: 'U17' }]} /></Field>
            <Field label={t('اختيار متعدد', 'Multi-select filter')}><MultiSelect label={t('المركز', 'Position')} value={multi} onChange={setMulti} options={[{ value: 'W', label: t('جناح', 'Winger') }, { value: 'ST', label: t('مهاجم', 'Striker') }, { value: 'CM', label: t('وسط', 'Midfielder') }]} /></Field>
            <Field label={t('التاريخ', 'Date picker')} htmlFor="ds-date"><DateField id="ds-date" defaultValue="2026-12-17" /></Field>
            <Field label={t('نص طويل', 'Textarea')} htmlFor="ds-ta"><Textarea id="ds-ta" defaultValue={t('ملاحظة فنية عن أداء اللاعب.', 'Technical note about the player’s performance.')} /></Field>
            <div className="space-y-4">
              <Checkbox checked={check} onChange={setCheck} label={t('أوافق على سياسة حماية القاصرين', 'I accept the minors’ safeguarding policy')} description={t('مطلوب لإرسال الطلب', 'Required to submit')} />
              <Toggle checked={toggle} onChange={setToggle} label={t('الظهور للكشافين', 'Scout visibility')} description={t('يمكن سحبها في أي وقت', 'Can be withdrawn at any time')} />
            </div>
            <RadioGroup name="ds-radio" legend={t('مستوى الظهور', 'Visibility level')} value={radio} onChange={setRadio} options={[{ value: 'public', label: t('عام', 'Public') }, { value: 'scouts', label: t('الكشافون الموثقون', 'Verified scouts'), description: t('موصى به للقاصرين', 'Recommended for minors') }, { value: 'private', label: t('خاص', 'Private') }]} />
            <div className="md:col-span-2">
              <p className="mb-2 text-[13px] font-bold">{t('رمز التحقق', 'OTP field')}</p>
              <OtpInput label={t('رمز التحقق', 'Verification code')} value={otp} onChange={setOtp} />
            </div>
          </Card>
        </Section>

        <Section id="nav" title={t('التنقل', 'Navigation')}>
          <Card className="space-y-6 p-5">
            <Breadcrumbs items={[{ label: t('الأكاديمية', 'Academy'), to: '/academy' }, { label: t('الفرق', 'Teams'), to: '/academy/teams' }, { label: t('النخبة تحت ١٥', 'Nokhba U15') }]} />
            <Tabs label="demo" value={tab} onChange={setTab} tabs={[{ id: 'a', label: t('الكل', 'All'), count: 9 }, { id: 'b', label: t('مقترح', 'Suggested'), count: 4 }, { id: 'c', label: t('معتمد', 'Approved'), count: 5 }]} />
            <Stepper steps={[t('الهوية', 'Identity'), t('الفروع', 'Branches'), t('البرامج', 'Programmes'), t('التحقق', 'Verification')]} current={2} />
            <Pagination page={page} pageCount={4} onChange={setPage} />
            <p className="text-[13px] text-ink-2">{t('الشريط الجانبي للأدوار وشريط التنقل السفلي للجوال والرأس العام موجودة في كل الشاشات.', 'Role sidebar, mobile bottom navigation and public header are live on every screen.')}</p>
          </Card>
        </Section>

        <Section id="badges" title={t('الشارات والرقائق والحالات', 'Chips, badges & status indicators')}>
          <Card className="space-y-4 p-5">
            <div className="flex flex-wrap gap-2">
              {(['neutral', 'ok', 'warn', 'err', 'info', 'gold', 'navy', 'emerald'] as const).map((tone) => <Badge key={tone} tone={tone}>{tone}</Badge>)}
              <SimTag />
            </div>
            <div className="flex flex-wrap gap-2">
              {['u13', 'u15', 'u17'].map((c) => <Chip key={c} selected={chips.includes(c)} onClick={() => setChips((xs) => (xs.includes(c) ? xs.filter((x) => x !== c) : [...xs, c]))}>{c.toUpperCase()}</Chip>)}
              <Chip icon={Sparkles} onRemove={() => toast({ title: t('تمت إزالة الفلتر', 'Filter removed'), tone: 'info' })}>{t('لديه فيديو', 'Has video')}</Chip>
            </div>
            <div className="flex flex-wrap gap-2">
              <PlayerStatusBadge status="active" /><PlayerStatusBadge status="invited" /><PlayerStatusBadge status="draft" />
              <VisibilityBadge v="public" /><VisibilityBadge v="scouts" /><VisibilityBadge v="private" />
              <VideoStatusBadge status="processing" /><VideoStatusBadge status="review" /><VideoStatusBadge status="published" />
              <ContactStatusBadge status="pending_academy" /><ContactStatusBadge status="approved" /><ContactStatusBadge status="declined" />
            </div>
            <div className="flex items-center gap-2">
              {['Selim Mostafa', 'Youssef Hassan', 'Fares Adel'].map((n, i) => <Avatar key={n} name={n} hue={i * 90 + 20} />)}
            </div>
          </Card>
        </Section>

        <Section id="cards" title={t('البطاقات', 'Cards')}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <PlayerCard player={player} academy={state.academies[0]} to={`/p/${player.id}`} />
            <AcademyCard academy={state.academies[0]} to="/a/a-nokhba" />
            <VideoCard video={video} to="/media/publish/v-final" />
            <div className="space-y-4">
              <StatCard label={t('اللاعبون النشطون', 'Active players')} value="214" delta={8} icon={Users} />
              <ProgressCard title={t('دقائق الذكاء الاصطناعي', 'AI minutes')} value={742} max={1200} tone="cyan" />
            </div>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <ConsentCard icon={Eye} title={t('الظهور للكشافين الموثقين', 'Visible to verified scouts')} description={t('يمكن للكشافين رؤية الملف وطلب التواصل عبر الأكاديمية.', 'Scouts can view the profile and request contact via the academy.')} checked={consent} onChange={setConsent} details={[t('لا تُشارك أرقام التواصل', 'Contact numbers are never shared')]} />
            <Card className="p-2">
              {state.notifications.slice(0, 2).map((n) => <NotificationItem key={n.id} n={n} onOpen={() => {}} />)}
            </Card>
          </div>
        </Section>

        <Section id="data" title={t('عرض البيانات', 'Data display')}>
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="p-5"><RadarChart values={Object.values(player.attributes)} labels={[t('سرعة', 'Pace'), t('مهارة', 'Tech'), t('رؤية', 'Vision'), t('بدنية', 'Phys'), t('إنهاء', 'Finish'), t('دفاع', 'Def')]} /></Card>
            <Card className="p-5"><AttributeBars items={[{ label: t('السرعة', 'Pace'), value: 88 }, { label: t('المهارة', 'Technique'), value: 81 }, { label: t('الرؤية', 'Vision'), value: 74 }]} /></Card>
            <Card className="p-5"><BarChart label="goals" data={[{ label: 'Aug', value: 3 }, { label: 'Sep', value: 5 }, { label: 'Oct', value: 4 }, { label: 'Nov', value: 7, highlight: true }]} /></Card>
          </div>
          <Card className="mt-4 overflow-hidden">
            <CardHeader title={t('جدول متجاوب', 'Responsive table')} subtitle={t('يتحول إلى بطاقات على الجوال', 'Becomes cards on mobile')} />
            <DataTable
              caption={t('لاعبون', 'Players')}
              rows={state.players.slice(0, 4)}
              rowKey={(p) => p.id}
              columns={[
                { key: 'n', header: t('اللاعب', 'Player'), render: (p) => <span className="font-bold">{tl(p.name)}</span> },
                { key: 'a', header: t('العمر', 'Age'), render: (p) => <span className="num">{p.age}</span> },
                { key: 's', header: t('الحالة', 'Status'), render: (p) => <PlayerStatusBadge status={p.status} /> },
                { key: 'r', header: t('التقييم', 'Rating'), render: (p) => <span className="num font-bold">{p.stats.rating.toFixed(1)}</span> },
              ]}
            />
          </Card>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Card className="p-5"><Timeline items={state.contactRequests[1].history.map((h, i) => ({ id: String(i), title: tl(h.action), meta: tl(h.actor), tone: h.tone }))} /></Card>
            <ComparisonTable players={state.players.filter((p) => ['p-yousef', 'p-ziyad'].includes(p.id))} academies={state.academies} />
          </div>
        </Section>

        <Section id="states" title={t('حالات الشاشة', 'Screen states')} note={t('يمكن تفعيل كل حالة على أي شاشة من «أدوات العرض» ← حالة الشاشة.', 'Every state can be forced on any screen via Controls → Screen state.')}>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card><EmptyState icon={Video} title={t('لا توجد فيديوهات بعد', 'No videos yet')} body={t('ارفع أول مباراة لبدء استوديو الذكاء الاصطناعي.', 'Upload your first match to start the AI studio.')} action={<Button icon={Upload} onClick={() => toast({ title: t('مثال فقط', 'Example only'), tone: 'info' })}>{t('رفع فيديو', 'Upload video')}</Button>} /></Card>
            <Card><ErrorState onRetry={() => toast({ title: t('إعادة المحاولة (محاكاة)', 'Retry (simulated)'), tone: 'info' })} /></Card>
            <Card><PermissionDenied requiredRoles={['academy_owner', 'ops_manager']} onSwitch={() => toast({ title: t('في الشاشات الحقيقية يبدّل هذا الدور', 'On real screens this switches role'), tone: 'info' })} /></Card>
            <Card className="p-5"><LoadingSkeleton /></Card>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <Callout tone="ok" title={t('نجاح', 'Success')}>{t('تم منح الموافقة وتسجيلها في سجل التدقيق.', 'Consent granted and recorded in the audit log.')}</Callout>
            <Callout tone="warn" title={t('تنبيه', 'Warning')}>{t('لاعب بدون موافقة نشر — سيُستبعد من الملخص.', 'Player without publishing consent — excluded from the highlight.')}</Callout>
            <Callout tone="err" title={t('خطأ', 'Error')}>{t('تعذّر إرسال الطلب.', 'The request could not be sent.')}</Callout>
            <Callout tone="info" icon={ShieldCheck} title={t('معلومة', 'Info')}>{t('اقتراحات الذكاء الاصطناعي تتطلب مراجعة بشرية.', 'AI suggestions require human review.')}</Callout>
          </div>
        </Section>

        <Section id="overlays" title={t('النوافذ والإشعارات', 'Modals, drawers, toasts & confirmations')}>
          <Card className="flex flex-wrap gap-3 p-5">
            <Button variant="secondary" onClick={() => setModal(true)}>{t('فتح نافذة', 'Open modal')}</Button>
            <Button variant="secondary" onClick={() => setDrawer(true)}>{t('فتح درج جانبي', 'Open drawer')}</Button>
            <Button variant="secondary" icon={Check} onClick={() => toast({ title: t('تم الحفظ', 'Saved'), body: t('رسالة نجاح قصيرة', 'A short success message') })}>{t('إشعار نجاح', 'Success toast')}</Button>
            <Button variant="secondary" onClick={() => toast({ title: t('تحذير', 'Warning'), body: t('رسالة تحذير', 'A warning message'), tone: 'warn' })}>{t('إشعار تحذير', 'Warning toast')}</Button>
            <Button variant="danger" onClick={() => setConfirm(true)}>{t('حوار تأكيد', 'Confirmation dialog')}</Button>
          </Card>
        </Section>

        <Section id="video" title={t('الفيديو والذكاء الاصطناعي', 'Video & AI components')}>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-5"><FileUpload onFile={(f) => toast({ title: t('تم اختيار الملف (محاكاة)', 'File selected (simulated)'), body: f.name, tone: 'info' })} /></Card>
            <Card className="p-5">
              <AiProgress progress={progress} />
              <div className="mt-4 flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => setProgress((p) => Math.max(0, p - 15))}>-15%</Button>
                <Button size="sm" variant="secondary" onClick={() => setProgress((p) => Math.min(100, p + 15))}>+15%</Button>
              </div>
            </Card>
          </div>
          <Card className="mt-4 p-5">
            <VideoTimeline duration={4800} clips={clips} selectedId={selClip} onSelect={setSelClip} />
          </Card>
          <div className="mt-3"><ProgressBar value={70} label="demo" /></div>
        </Section>
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={t('نافذة حوار', 'Modal dialog')} description={t('تُعرض كورقة سفلية على الجوال.', 'Shown as a bottom sheet on mobile.')} footer={<><Button variant="secondary" onClick={() => setModal(false)}>{t('إلغاء', 'Cancel')}</Button><Button onClick={() => { setModal(false); toast({ title: t('تم', 'Done') }) }}>{t('تأكيد', 'Confirm')}</Button></>}>
        <Field label={t('ملاحظة', 'Note')} htmlFor="ds-m"><Textarea id="ds-m" /></Field>
      </Modal>
      <Drawer open={drawer} onClose={() => setDrawer(false)} title={t('درج جانبي', 'Drawer')} footer={<Button block onClick={() => setDrawer(false)}>{t('تطبيق', 'Apply')}</Button>}>
        <div className="space-y-4">
          <MultiSelect label={t('المركز', 'Position')} value={multi} onChange={setMulti} options={[{ value: 'W', label: t('جناح', 'Winger') }, { value: 'ST', label: t('مهاجم', 'Striker') }]} />
          <SearchInput label="search" value={q} onChange={setQ} />
          <p className="flex items-center gap-2 text-[13px] text-ink-2"><Search className="size-4" aria-hidden /> {t('يُستخدم لفلاتر البحث على الجوال.', 'Used for search filters on mobile.')}</p>
          <p className="flex items-center gap-2 text-[13px] text-ink-2"><Megaphone className="size-4" aria-hidden /> {t('يدعم Escape وحصر التركيز.', 'Supports Escape and focus trapping.')}</p>
        </div>
      </Drawer>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={() => toast({ title: t('تم الحذف (مثال)', 'Deleted (example)'), tone: 'warn' })} title={t('حذف العنصر؟', 'Delete this item?')} body={t('لا يمكن التراجع عن هذا الإجراء.', 'This action cannot be undone.')} confirmLabel={t('حذف', 'Delete')} tone="danger" />
    </>
  )
}
