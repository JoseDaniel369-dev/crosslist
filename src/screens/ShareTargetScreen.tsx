import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { PastePanel } from '../components/PastePanel'
import { parseList } from '../domain/parseList'
import { useShopSession } from '../state/shopSession'
import { useAddItems } from '../state/useAddItems'

/**
 * «Compartir» target on Android: a list arriving from WhatsApp or notes is shown already
 * understood and sorted (the same paste panel) and is added with one tap. It only exists where the
 * system offers CrossList as a share target (Web Share Target, Android).
 */
export function ShareTargetScreen() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const items = useShopSession((s) => s.items)
  const ready = useShopSession((s) => s.ready)
  const order = useShopSession((s) => s.sectionOrder)
  const { memory, add } = useAddItems(items)

  // The shared text comes in `text`; some apps send it in `title` and the address in `url`.
  const shared = useMemo(
    () => params.get('text') || params.get('title') || params.get('url') || '',
    [params],
  )
  const [text, setText] = useState(shared)

  // Without the list loaded we would not know which products are already there, and they would be duplicated instead of added up.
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
