import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { useMotionPreference } from '@/app/providers/MotionPreferenceProvider'
import { StudioIcon } from '@/components/common/StudioIcon'
import { assetUrl } from '@/services/catalog/repository'
import type { Series } from '@/types/domain'
import { useNeonBorder } from '@/components/common/useNeonBorder'

export function FeaturedStage({ series }: { series: Series[] }) {
  const preferred = series.findIndex(s => s.featured)
  const [selected, setSelected] = useState<string | null>(null)
  const [playing, setPlaying] = useState<boolean | null>(null)
  const [focused, setFocused] = useState(false)
  const [pageVisible, setPageVisible] = useState(() => !document.hidden)
  const [interaction, setInteraction] = useState(0)
  const { reduced } = useMotionPreference()
  const neon = useNeonBorder<HTMLDivElement>()
  const index = Math.max(0, selected ? series.findIndex(s => s.id === selected) : preferred)
  const item = series[index] || series[0]
  const autoplay = playing ?? !reduced
  useEffect(() => {
    const update = () => setPageVisible(!document.hidden)
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  useEffect(() => {
    if (!autoplay || !pageVisible || !neon.visible || focused || series.length < 2) return
    const timer = window.setTimeout(() => setSelected(series[(index + 1) % series.length].id), 10000)
    return () => window.clearTimeout(timer)
  }, [autoplay, pageVisible, neon.visible, focused, series, index, interaction])
  if (!item) return null
  const count = item.seasons.reduce((n, season) => n + season.episodes.length, 0)
  function step(direction: number) {
    setSelected(series[(index + direction + series.length) % series.length].id)
    setInteraction(n => n + 1)
  }
  return <section className="featured-stage" aria-label="Séries em destaque">
    <motion.div ref={neon.ref} className="stage-frame neon-border" data-neon-active={neon.visible}
      onFocusCapture={() => setFocused(true)} onBlurCapture={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false) }}
      initial={{ opacity: 0, y: reduced ? 0 : 12 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : .65, ease: [.22, 1, .36, 1] }}>
      <AnimatePresence initial={false}>
        <motion.div className="stage-art" key={item.id}
          initial={{ opacity: 0, scale: reduced ? 1 : 1.045 }} animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .65, ease: [.22, 1, .36, 1] }}>
          <img src={assetUrl(item.banner)} alt="" fetchPriority={index === Math.max(0, preferred) ? 'high' : 'auto'} />
        </motion.div>
      </AnimatePresence>
      <div className="stage-shade" aria-hidden="true" />
      <div className="stage-grid" aria-hidden="true" />
      <div className="stage-corner stage-corner-top" aria-hidden="true" />
      <div className="stage-corner stage-corner-bottom" aria-hidden="true" />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div className="stage-content" key={item.id}
          initial={{ opacity: 0, y: reduced ? 0 : 14 }} animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduced ? 0 : -8 }} transition={{ duration: reduced ? 0 : .25 }}>
          <p className="stage-label"><span className="stage-signal" /> SÉRIE EM DESTAQUE</p>
          <h1>{item.title}</h1>
          <div className="stage-meta"><span>{item.category}</span><i /><span>{count} episódios</span></div>
          <p className="stage-description">{item.description}</p>
          <Link className="button primary stage-action" to={'/serie/' + encodeURIComponent(item.id)}>
            Explorar série <StudioIcon name="arrow-right" size={18} />
          </Link>
        </motion.div>
      </AnimatePresence>
      <div className="stage-index" aria-hidden="true"><span>{String(index + 1).padStart(2, '0')}</span> / {String(series.length).padStart(2, '0')}</div>
    </motion.div>
    <div className="stage-controls" data-advancing={autoplay && pageVisible && neon.visible && !focused}>
      <div className="stage-tabs" aria-label="Escolher série em destaque">
        {series.map((s, i) => <button key={s.id} type="button" className="stage-tab"
          aria-label={'Destacar ' + s.title} aria-pressed={index === i} onClick={() => { setSelected(s.id); setInteraction(n => n + 1) }}>
          <span className="stage-tab-line" /><span className="stage-tab-name">{s.title}</span>
        </button>)}
      </div>
      {series.length > 1 && <div className="stage-arrows">
        <button type="button" aria-label={autoplay ? 'Pausar alternância automática' : 'Iniciar alternância automática'}
          title={autoplay ? 'Pausar alternância' : 'Iniciar alternância'} onClick={() => setPlaying(!autoplay)}>
          {autoplay ? <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zm6 0h4v14h-4z" /></svg> :
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m8 5 11 7-11 7z" /></svg>}
        </button>
        <button type="button" aria-label="Série anterior em destaque" onClick={() => step(-1)}><StudioIcon name="arrow-left" /></button>
        <button type="button" aria-label="Próxima série em destaque" onClick={() => step(1)}><StudioIcon name="arrow-right" /></button>
      </div>}
    </div>
  </section>
}
