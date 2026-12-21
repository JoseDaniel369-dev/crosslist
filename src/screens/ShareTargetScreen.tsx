import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { PastePanel } from '../components/PastePanel'
import { parseList } from '../domain/parseList'
import { useShopSession } from '../state/shopSession'
import { useAddItems } from '../state/useAddItems'

/**
 * Destino de «Compartir» en Android: una lista que llega de WhatsApp o de las notas se ve ya
 * entendida y clasificada (el mismo panel de pegar) y se añade con un toque. Solo existe donde el
 * sistema ofrece CrossList como destino al compartir (Web Share Target, Android).
 */
export function ShareTargetScreen() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const items = useShopSession((s) => s.items)
  const ready = useShopSession((s) => s.ready)
  const order = useShopSession((s) => s.sectionOrder)
  const { memory, add } = useAddItems(items)

  // El texto compartido viene en `text`; algunas apps lo mandan en `title` y la dirección en `url`.
  const shared = useMemo(
    () => params.get('text') || params.get('title') || params.get('url') || '',
    [params],
  )
  const [text, setText] = useState(shared)

  // Sin la lista cargada no se sabría qué productos ya están y se duplicarían en vez de sumar.
  if (!ready) return null

  return (
    <PastePanel
      text={text}
      onText={setText}
      items={items}
      memory={memory}
      order={order}
      onConfirm={(value) => {
        add(parseList(value))
        navigate('/', { replace: true })
      }}
      onCancel={() => navigate('/', { replace: true })}
    />
  )
}
