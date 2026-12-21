import { useEffect, useRef } from 'react'
import { leavePresence, writePresence } from '../api/presence'
import type { SectionId } from '../domain/types'
import { useApp } from './app'

interface PresenceInfo {
  sectionId: SectionId | null
  done: number
  total: number
}

/**
 * Tells the rest of the household where I am: the target's section and how many I have done. It only writes
 * when something changes (section, done or total), never with a heartbeat. When leaving target mode
 * I stop counting as «shopping» but keep the section split.
 */
export function usePresenceWriter(active: boolean, { sectionId, done, total }: PresenceInfo): void {
  const hid = useApp((s) => s.householdId)
  const uid = useApp((s) => s.uid)
  const storeId = useApp((s) => s.store?.id)
  const wrote = useRef(false)

  useEffect(() => {
    if (!active || !hid || !uid || !storeId) return
    const mine = useApp.getState().sessions.find((s) => s.uid === uid)
    writePresence(hid, uid, {
      storeId,
      currentSectionId: sectionId,
      done,
      total,
      assignedSections: mine?.assignedSections ?? [],
    })
    wrote.current = true
  }, [active, hid, uid, storeId, sectionId, done, total])

  useEffect(
    () => () => {
      if (wrote.current && hid && uid) leavePresence(hid, uid)
      wrote.current = false
    },
    [hid, uid],
  )
}
