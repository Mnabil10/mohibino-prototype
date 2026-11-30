import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { FileVideo, ShieldCheck, Sparkles, Upload as UploadIcon, X } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Button, Card, CardHeader, DateField, Field, Input, ProgressBar, RadioGroup, Select } from '../../components/ui/primitives'
import { Callout, ScreenState, useToast } from '../../components/ui/feedback'
import { FileUpload } from '../../components/ui/domain'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'

export default function MediaUploadPage() {
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
  const navigate = useNavigate()
  const toast = useToast()
  const academyId = sel.currentAcademyId(state)
  const teams = state.teams.filter((tm) => tm.academyId === academyId)
  const [kind, setKind] = useState<'match' | 'training'>('match')
  const [teamId, setTeamId] = useState(teams.find((tm) => tm.id === 't-u15')?.id ?? teams[0]?.id ?? '')
  const [opponent, setOpponent] = useState('')
  const [date, setDate] = useState('2026-11-29')
  const [titleAr, setTitleAr] = useState('')
  const [titleEn, setTitleEn] = useState('')
  const [edited, setEdited] = useState(false)
  const [file, setFile] = useState<{ name: string; sizeMb: number } | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [uploading, setUploading] = useState<number | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const team = sel.team(state, teamId)

  // Auto-suggest a bilingual title from team + opponent until the user edits it.
  const suggestedAr = !team ? '' : kind === 'training' ? `حصة تدريبية — ${team.name.ar}` : `${team.name.ar} ضد ${opponent || '…'}`
  const suggestedEn = !team ? '' : kind === 'training' ? `Training session — ${team.name.en}` : `${team.name.en} vs ${opponent || '…'}`
  const shownAr = edited ? titleAr : suggestedAr
  const shownEn = edited ? titleEn : suggestedEn
  const startEdit = () => {
    if (!edited) {
      setTitleAr(suggestedAr)
      setTitleEn(suggestedEn)
      setEdited(true)
    }
  }

  useEffect(() => () => window.clearInterval(timer.current), [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!shownAr.trim() || shownAr.includes('…')) errs.title = t('أدخل عنوانًا واضحًا للفيديو', 'Enter a clear video title')
    if (kind === 'match' && !opponent.trim()) errs.opponent = t('أدخل اسم الخصم', 'Enter the opponent')
    if (!teamId) errs.team = t('اختر الفريق', 'Choose a team')
    if (!file) errs.file = t('اختر ملف الفيديو أو استخدم الملف التجريبي', 'Choose a video file or use the sample file')
    setErrors(errs)
    if (Object.keys(errs).length) {
      toast({ title: t('يرجى إكمال الحقول المطلوبة', 'Please complete the required fields'), tone: 'warn' })
      return
    }
    setUploading(0)
    let p = 0
    timer.current = window.setInterval(() => {
      p = Math.min(100, p + 14)
      setUploading(p)
      if (p >= 100) {
        window.clearInterval(timer.current)
        const id = actions.uploadVideo({
          title: { ar: shownAr, en: shownEn || shownAr },
          kind,
          teamId,
          opponent: kind === 'match' ? { ar: opponent, en: opponent } : undefined,
          date,
          fileName: file!.name,
          sizeMb: file!.sizeMb,
          durationSec: kind === 'match' ? 5400 : 2700,
        })
        toast({ title: t('اكتمل الرفع (محاكاة)', 'Upload complete (simulated)'), body: t('بدأ التحليل بالذكاء الاصطناعي', 'AI analysis has started'), tone: 'ok' })
        navigate(`/media/processing/${id}`)
      }
    }, 200)
  }

  return (
    <>
      <PageHeader
        title={t('رفع فيديو مباراة أو تدريب', 'Upload match or training video')}
        subtitle={t('سيحلل الذكاء الاصطناعي الفيديو ويقترح اللقطات، ثم يراجعها المدرب قبل أي نشر.', 'AI will analyse the video and suggest moments, then a coach reviews them before anything is published.')}
        crumbs={[{ label: t('المحتوى', 'Media'), to: '/media' }, { label: t('رفع فيديو', 'Upload') }]}
      />
      <ScreenState requiredRoles={['media_manager', 'academy_owner']}>
        <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-6">
            <Card>
              <CardHeader title={t('ملف الفيديو', 'Video file')} icon={FileVideo} />
              <div className="px-5 pb-5">
                {file ? (
                  <div className="flex items-center gap-3 rounded-2xl border border-line bg-canvas p-4">
                    <span className="grid size-11 place-items-center rounded-xl bg-navy text-emerald"><FileVideo className="size-5" aria-hidden /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-bold" dir="ltr">{file.name}</p>
                      <p className="text-[12.5px] text-ink-2 num">{n(file.sizeMb)} MB</p>
                    </div>
                    <Button variant="ghost" size="sm" icon={X} onClick={() => setFile(null)} disabled={uploading !== null}>{t('إزالة', 'Remove')}</Button>
                  </div>
                ) : (
                  <FileUpload onFile={(f) => { setFile(f); setErrors((e) => ({ ...e, file: '' })) }} />
                )}
                {errors.file && <p role="alert" className="mt-2 text-[12px] font-semibold text-error">{errors.file}</p>}
                {uploading !== null && (
                  <div className="mt-4" aria-live="polite">
                    <div className="mb-1.5 flex justify-between text-[13px] font-bold">
                      <span>{t('جارٍ الرفع…', 'Uploading…')}</span>
                      <span className="num">{n(uploading)}%</span>
                    </div>
                    <ProgressBar value={uploading} tone="cyan" label={t('تقدم الرفع', 'Upload progress')} />
                  </div>
                )}
              </div>
            </Card>

            <Card>
              <CardHeader title={t('تفاصيل الفيديو', 'Video details')} icon={Sparkles} />
              <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <RadioGroup
                    name="kind"
                    legend={t('نوع الفيديو', 'Video type')}
                    value={kind}
                    onChange={setKind}
                    inline
                    options={[
                      { value: 'match', label: t('مباراة', 'Match'), description: t('مباراة رسمية أو ودية', 'Official or friendly match') },
                      { value: 'training', label: t('حصة تدريبية', 'Training session'), description: t('تمارين ومهارات فردية', 'Drills and individual skills') },
                    ]}
                  />
                </div>
                <Field label={t('الفريق', 'Team')} htmlFor="team" required error={errors.team}>
                  <Select id="team" value={teamId} onChange={(e) => setTeamId(e.target.value)} options={teams.map((tm) => ({ value: tm.id, label: tl(tm.name) }))} />
                </Field>
                {kind === 'match' ? (
                  <Field label={t('الخصم', 'Opponent')} htmlFor="opp" required error={errors.opponent}>
                    <Input id="opp" value={opponent} aria-invalid={!!errors.opponent} onChange={(e) => setOpponent(e.target.value)} placeholder={t('مثال: صقور الدلتا', 'e.g. Delta Falcons')} />
                  </Field>
                ) : (
                  <div />
                )}
                <Field label={t('تاريخ التصوير', 'Recorded on')} htmlFor="date">
                  <DateField id="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </Field>
                <div />
                <Field label={t('العنوان بالعربية', 'Title (Arabic)')} htmlFor="tar" required error={errors.title} hint={!edited ? t('مقترح تلقائيًا — يمكنك تعديله', 'Auto-suggested — you can edit it') : undefined}>
                  <Input id="tar" dir="rtl" value={shownAr} aria-invalid={!!errors.title} onFocus={startEdit} onChange={(e) => { startEdit(); setTitleAr(e.target.value) }} />
                </Field>
                <Field label={t('العنوان بالإنجليزية', 'Title (English)')} htmlFor="ten">
                  <Input id="ten" dir="ltr" value={shownEn} onFocus={startEdit} onChange={(e) => { startEdit(); setTitleEn(e.target.value) }} />
                </Field>
              </div>
            </Card>
          </div>

          <aside className="space-y-4">
            <Callout tone="ok" icon={ShieldCheck} title={t('النشر يحترم الموافقات', 'Publishing respects consent')}>
              {t('اللاعبون الذين لا يملكون موافقة نشر من ولي الأمر يُستبعدون تلقائيًا من أي ملخص منشور.', 'Players without guardian publishing consent are automatically excluded from any published highlight.')}
            </Callout>
            <Callout tone="gold" title={t('معالجة محاكاة', 'Simulated processing')}>
              {t('لا يتم رفع أي ملف فعليًا ولا تُستخدم خدمة ذكاء اصطناعي حقيقية في هذا النموذج.', 'No file is actually uploaded and no real AI service is used in this prototype.')}
            </Callout>
            <Card className="p-5" as="div">
              <h2 className="text-[14px] font-extrabold">{t('ما الذي سيحدث بعد ذلك؟', 'What happens next?')}</h2>
              <ol className="mt-3 space-y-2 text-[13px] text-ink-2 list-decimal ps-5">
                <li>{t('تحليل المشاهد والتعرف على اللاعبين', 'Scene analysis and player identification')}</li>
                <li>{t('اقتراح لقطات: أهداف، مراوغات، تصديات', 'Suggested clips: goals, dribbles, saves')}</li>
                <li>{t('مراجعة المدرب واعتماد اللقطات', 'Coach reviews and approves clips')}</li>
                <li>{t('بناء الملخص ونشره على يوتيوب', 'Build the highlight and publish to YouTube')}</li>
              </ol>
            </Card>
            <Button type="submit" size="lg" block icon={UploadIcon} loading={uploading !== null}>
              {t('رفع وبدء التحليل', 'Upload & start analysis')}
            </Button>
          </aside>
        </form>
      </ScreenState>
    </>
  )
}
