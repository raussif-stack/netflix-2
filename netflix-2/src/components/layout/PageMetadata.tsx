import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { useCatalog } from '@/app/providers/CatalogProvider'
import { findEpisode } from '@/types/domain'
import { assetUrl } from '@/services/catalog/repository'

export function PageMetadata() {
  const { pathname } = useLocation()
  const { series } = useCatalog()
  useEffect(() => {
    const parts = pathname.split('/').map(p => { try { return decodeURIComponent(p) } catch { return p } })
    const item = parts[1] === 'serie' ? series.find(s => s.id === parts[2]) : undefined
    const episode = parts[1] === 'assistir' ? findEpisode(series, parts[3] || '') : undefined
    const title = item?.title || episode?.episode.customTitle || episode?.episode.title || 'NETFLIX 2%'
    document.title = title === 'NETFLIX 2%' ? title : title + ' — NETFLIX 2%'
    const description = item?.description || episode?.series.description || 'Plataforma de séries e episódios NETFLIX 2%.'
    function meta(property: string, content: string, attr = 'name') {
      let el = document.head.querySelector<HTMLMetaElement>('meta[' + attr + '="' + property + '"]')
      if (!el) { el = document.createElement('meta'); el.setAttribute(attr, property); document.head.appendChild(el) }
      el.content = content
    }
    meta('description', description)
    meta('og:title', document.title, 'property')
    meta('og:description', description, 'property')
    const image = item?.banner || episode?.series.banner || series.find(s => s.featured)?.banner
    meta('og:image', image ? new URL(assetUrl(image), window.location.origin).href : '', 'property')
    meta('robots', ['/perfil','/admin','/login','/cadastro','/minha-lista','/historico','/redefinir-senha'].includes(pathname) ? 'noindex' : 'index,follow')
  }, [pathname, series])
  return null
}