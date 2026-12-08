import { useState } from 'react'
import { useParams } from 'react-router'
import { ArrowRight, CheckCircle2, Clock, Dumbbell, FileVideo, ListChecks, Lock, Target, Upload, X } from 'lucide-react'
import { Button, LinkButton } from '../../components/ui/primitives'
import { Callout, EmptyState, useToast } from '../../components/ui/feedback'
import { FileUpload } from '../../components/ui/domain'
import { SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { DrillCard } from '../../components/signature/drills'
import { useI18n } from '../../lib/i18n'
import { ATTR_LABEL } from '../../lib/experience'
import { JOURNEY_PLAYER_ID, sel, useStore } from '../../lib/store'

/** One home drill, seen by the player: how to do it, then film the proof on the phone and send it to the coach. */
export default function PlayerDrillPage() {
  const { assignmentId } = useParams()
  const { state, actions } = useStore()
  const { t, tl, n, d } = useI18n()
  const status = useSigStatus()
  const toast = useToast()
  const [file, setFile] = useState<{ name: string; sizeMb: number } | null>(null)
  const a = state.drillAssignments.find((x) => x.id === assignmentId && x.playerId === JOURNEY_PLAYER_ID && x.status !== 'withdrawn')
  const drill = sel.drill(state, a?.drillId)

  if (!a || !drill)
    return (
      <StageGate requiredRoles={['player']}>
        <div className="space-y-6">
        <SpotlightHero status={status} compact eyebrow={t('تمرين البيت', 'Home drill')} title={t('التمرين غير متاح', 'Drill unavailable')} />
        <div className="panel">
          <EmptyState icon={Dumbbell} title={t('التمرين غير موجود', 'Drill not found')} body={t('ربما سُحب التمرين أو أُعيد ضبط بيانات العرض.', 'The drill may have been withdrawn or the demo data reset.')} action={<LinkButton to="/player" iconEnd={ArrowRight}>{t('العودة لتماريني', 'Back to my drills')}</LinkButton>} />
        </div>
        </div>
      </StageGate>
    )

  const send = () => {
    if (!file) return
    actions.submitDrill(a.id, file)
    setFile(null)
    toast({ tone: 'ok', title: t('وصل الفيديو لمدربك', 'Your coach has the video'), body: t('سيقيّمه ويكتب لك ملاحظة. أسرتك ترى التقييم أيضًا.', 'They’ll rate it and leave you a note. Your family sees the review too.') })
  }

  return (
    <StageGate requiredRoles={['player']}>
      <div className="space-y-6">
        <SpotlightHero
          status={status}
          compact
          eyebrow={t(`تمرين البيت · ${ATTR_LABEL[drill.focus].ar}`, `Home drill · ${ATTR_LABEL[drill.focus].en}`)}
          title={tl(drill.title)}
          subtitle={tl(a.reason)}
          stats={[
            { label: t('المدة', 'Time'), value: t(`${n(drill.minutes)} دقيقة`, `${drill.minutes} min`) },
            { label: t('الموعد', 'Due'), value: d(a.dueOn) },
            { label: t('من', 'From'), value: tl(a.assignedBy) },
          ]}
        />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-6">
            <StageSection id="how-h" kicker={t('الخطوة ١', 'Step 1')} title={t('كيف تؤدي التمرين', 'How to do it')}>
              <p className="flex gap-2 text-[14px] leading-relaxed"><ListChecks className="mt-0.5 size-5 shrink-0 text-emerald-ink" aria-hidden />{tl(drill.howTo)}</p>
              <p className="mt-3 flex gap-2 rounded-xl bg-inset p-3 text-[13.5px] font-bold"><Target className="mt-0.5 size-5 shrink-0 text-gold-ink" aria-hidden />{t('الهدف:', 'Target:')} {tl(drill.target)}</p>
            </StageSection>

            <StageSection id="proof-h" kicker={t('الخطوة ٢', 'Step 2')} title={t('صوّر نفسك وأرسل الفيديو', 'Film yourself and send it')} meaning={t('ثبّت الموبايل أفقيًا بحيث يظهر جسمك كاملًا والكرة.', 'Prop the phone up in landscape so your whole body and the ball are in frame.')}>
              {a.status === 'assigned' ? (
                file ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 rounded-2xl border border-line bg-inset p-4">
                      <span className="grid size-11 place-items-center rounded-xl bg-cyan-soft text-cyan-ink"><FileVideo className="size-5" aria-hidden /></span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-bold" dir="ltr">{file.name}</p>
                        <p className="text-[12.5px] text-ink-2 num">{n(file.sizeMb)} MB</p>
                      </div>
                      <Button variant="ghost" size="sm" icon={X} onClick={() => setFile(null)}>{t('إزالة', 'Remove')}</Button>
                    </div>
                    <Button size="lg" block icon={Upload} onClick={send}>{t('أرسل لمدربك', 'Send to your coach')}</Button>
                  </div>
                ) : (
                  <FileUpload phone onFile={setFile} sample={{ name: `${drill.id}_proof.mp4`, sizeMb: 74 }} hint={t('فيديو قصير يكفي (دقيقة إلى ثلاث). لا يُرفع أي ملف فعليًا في النموذج.', 'A short video is enough (one to three minutes). Nothing is actually uploaded in the prototype.')} />
                )
              ) : a.status === 'submitted' ? (
                <Callout tone="gold" icon={Clock} title={t('وصل الفيديو — بانتظار تقييم المدرب', 'Video received — waiting for your coach')}>
                  {t(`أرسلته ${d(a.submission!.at)}. سيصلك إشعار عندما يقيّمه.`, `Sent ${d(a.submission!.at)}. You’ll be notified when it’s reviewed.`)}
                </Callout>
              ) : (
                <Callout tone="ok" icon={CheckCircle2} title={t('قيّم المدرب هذا التمرين', 'Your coach reviewed this drill')}>
                  {t('التقييم والملاحظة في البطاقة بجانبك.', 'The rating and note are in the card alongside.')}
                </Callout>
              )}
            </StageSection>
          </div>

          <aside className="space-y-4">
            <DrillCard assignment={a} />
            <Callout tone="ok" icon={Lock} title={t('فيديو خاص', 'A private video')}>
              {t('يراه مدربك وأسرتك وطاقم أكاديميتك فقط، ولا يُنشر أبدًا. إذا سحب ولي أمرك الموافقة يُحذف فورًا.', 'Only your coach, your family and your academy staff see it, and it is never published. If your guardian withdraws consent it is deleted at once.')}
            </Callout>
          </aside>
        </div>
      </div>
    </StageGate>
  )
}
