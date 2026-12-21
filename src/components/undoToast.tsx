import { toast } from 'sonner'
import { UndoToastRow, type UndoToastProps } from './UndoToastRow'

export type { UndoStatus } from './UndoToastRow'

export const UNDO_TOAST_ID = 'undo'

/** Shows (or replaces) the single undo toast. */
export function showUndoToast(props: UndoToastProps): void {
  toast.custom(
    (t) => (
      <UndoToastRow
        {...props}
        onUndo={() => {
          props.onUndo()
          toast.dismiss(t)
        }}
      />
    ),
    { id: UNDO_TOAST_ID, duration: 5000 },
  )
}

export function dismissUndoToast(): void {
  toast.dismiss(UNDO_TOAST_ID)
}
