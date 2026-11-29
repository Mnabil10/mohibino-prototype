import { useState } from 'react'
import { Film, PlaySquare, Scissors } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Badge, Card, CardHeader, LinkButton, cn, type Tone } from '../../components/ui/primitives'
import { EmptyState, ScreenState } from '../../components/ui/feedback'
import { SimulatedYouTube, VideoThumb, fmtTime } from '../../components/ui/domain'
import { useI18n } from '../../lib/i18n'
import { JOURNEY_PLAYER_ID, sel, useStore } from '../../lib/store'
import type { Clip } from '../../lib/types'

export default function PlayerVideosPage() {
  const { state } = useStore()
  const { t, tl, d, n } = useI18n()
  const player = sel.player(state, JOURNEY_PLAYER_ID)
  const videos = (player?.videoIds ?? []).map((id) => sel.video(state, id)).filter((v): v is NonNullable<typeof v> => !!v)
  const [selected, setSelected] = useState<string | undefined>(videos[0]?.id)
  const current = videos.find((v) => v.id === selected) ?? videos[0]
  const myClips = state.clips.filter((c) => player && c.playerIds.includes(player.id))
  const statusTone: Record<Clip['status'], [Tone, string]> = {
    suggested: ['gold', t('مقترح — بانتظار المدرب', 'Suggested — awaiting coach')],
    approved: ['ok', t('معتمد', 'Approved')],
    rejected: ['neutral', t('غير مستخدم', 'Not used')],
  }

  return (
    <>
      <PageHeader title={t('فيديوهاتي وملخصاتي', 'My videos & highlights')} subtitle={t('الملخصات المنشورة على ملفك واللقطات التي ظهرت فيها.', 'Highlights published on your profile and clips you appear in.')} crumbs={[{ label: t('لوحتي', 'My dashboard'), to: '/player' }, { label: t('فيديوهاتي', 'My videos') }]} />
      <ScreenState requiredRoles={['player']} empty={<EmptyState icon={PlaySquare} title={t('لا توجد فيديوهات بعد', 'No videos yet')} />}>
        {!current ? (
          <Card>
            <EmptyState icon={PlaySquare} title={t('لا توجد ملخصات منشورة بعد', 'No published highlights yet')} body={t('تظهر الملخصات بعد أن تنشرها أكاديميتك بموافقة ولي أمرك.', 'Highlights appear after your academy publishes them with your guardian’s consent.')} action={<LinkButton to={`/p/${JOURNEY_PLAYER_ID}`} variant="secondary">{t('عرض ملفي العام', 'View my public profile')}</LinkButton>} />
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <div className="min-w-0 space-y-3">
              <SimulatedYouTube video={current} />
              <h2 className="text-[17px] font-extrabold">{tl(current.highlightTitle ?? current.title)}</h2>
              <p className="text-[13px] text-ink-2">{d(current.publishedAt ?? current.date)} · <span className="num">{n(current.views ?? 0)}</span> {t('مشاهدة', 'views')}</p>
            </div>
            <Card>
              <CardHeader title={t('ملخصاتي', 'My highlights')} icon={Film} />
              <ul className="space-y-2 px-3 pb-3">
                {videos.map((v) => (
                  <li key={v.id}>
                    <button type="button" onClick={() => setSelected(v.id)} aria-pressed={current.id === v.id} className={cn('flex w-full items-center gap-3 rounded-xl p-2 text-start', current.id === v.id ? 'bg-cyan-soft' : 'hover:bg-canvas')}>
                      <VideoThumb video={v} className="w-24 shrink-0" />
                      <span className="min-w-0 text-[13px] font-bold line-clamp-2">{tl(v.highlightTitle ?? v.title)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        )}

        <Card className="mt-6">
          <CardHeader title={t('اللقطات التي ظهرت فيها', 'Clips featuring me')} subtitle={t('يقترحها الذكاء الاصطناعي ويعتمدها المدرب', 'Suggested by AI, approved by the coach')} icon={Scissors} />
          {myClips.length === 0 ? (
            <EmptyState compact title={t('لا توجد لقطات بعد', 'No clips yet')} />
          ) : (
            <ul className="divide-y divide-line">
              {myClips.map((c) => {
                const v = sel.video(state, c.videoId)
                return (
                  <li key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-bold">{tl(c.label)}</span>
                      <span className="block text-[12.5px] text-ink-2">{tl(v?.title)} · <span className="num" dir="ltr">{fmtTime(c.start)}</span></span>
                    </span>
                    <Badge tone={statusTone[c.status][0]}>{statusTone[c.status][1]}</Badge>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </ScreenState>
    </>
  )
}
