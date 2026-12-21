import { Ban, Check, Clock3, RotateCcw, Trash2, Undo2 } from 'lucide-react'

export type UndoStatus = 'cart' | 'missing' | 'later' | 'removed' | 'reopened' | 'reordered'

const STATUS = {
  cart: { text: 'EN EL CARRO', Icon: Check, className: 'text-cart' },
  missing: { text: 'NO HAY', Icon: Ban, className: 'text-board-error' },
  later: { text: 'MÁS TARDE', Icon: Clock3, className: 'text-board-signal' },
  reopened: { text: 'DE NUEVO PENDIENTE', Icon: RotateCcw, className: 'text-board-ink-2' },
  removed: { text: 'QUITADO DE LA LISTA', Icon: Trash2, className: 'text-board-ink-2' },
  reordered: { text: 'ORDEN DEL RECORRIDO', Icon: RotateCcw, className: 'text-board-ink-2' },
} as const

export interface UndoToastProps {
  status: UndoStatus
  name: string
  onUndo: () => void
}

/**
 * Aviso como una fila del panel de salidas: el estado en pequeño arriba, el
 * producto entero debajo y «Deshacer» como segmento de 56 px a la derecha. Sin
 * sombra: lo separa el borde.
 */
export function UndoToastRow({ status, name, onUndo }: UndoToastProps) {
  const { text, Icon, className } = STATUS[status]
  return (
    <div className="flex h-[59px] w-[min(var(--width,356px),calc(100vw-32px))] items-stretch overflow-hidden rounded-2xl border-[1.5px] border-board-outline bg-board text-flap-ink">
      <div className="flex min-w-0 flex-1 flex-col justify-center pr-3 pl-4">
        <p
          className={`flex items-center gap-1 text-[12px] font-extrabold tracking-[0.08em] ${className}`}
        >
          <Icon aria-hidden className="size-3.5" strokeWidth={3} />
          {text}
        </p>
        <p className="truncate text-[16px] leading-snug font-semibold">{name}</p>
      </div>
      <button
        type="button"
        onClick={onUndo}
        className="flex shrink-0 items-center gap-1.5 border-l-[1.5px] border-board-outline bg-flap px-5 text-[16px] font-extrabold transition-colors duration-120 ease-out focus-visible:-outline-offset-3 active:bg-board"
      >
        <Undo2 aria-hidden className="size-5" strokeWidth={2.5} />
        Deshacer
      </button>
    </div>
  )
}
