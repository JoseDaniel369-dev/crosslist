import type { Ref } from 'react'
import { MAX_NAME_LENGTH } from '../domain/members'
import { Avatar } from './Avatar'
import { ColorPicker } from './ColorPicker'
import { TextField } from './TextField'

interface ProfileFieldsProps {
  name: string
  color: string
  onName: (name: string) => void
  onColor: (color: string) => void
  autoFocus?: boolean
  nameError?: string | null
  nameRef?: Ref<HTMLInputElement>
}

/** Nombre y color con los que te ve el hogar, con vista previa. */
export function ProfileFields({
  name,
  color,
  onName,
  onColor,
  autoFocus,
  nameError,
  nameRef,
}: ProfileFieldsProps) {
  return (
    <div className="space-y-5">
      <div className="flex items-end gap-3">
        <TextField
          label="Tu nombre"
          value={name}
          onChange={onName}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="given-name"
          enterKeyHint="next"
          autoFocus={autoFocus}
          placeholder="Ana"
          error={nameError}
          inputRef={nameRef}
          className="min-w-0 flex-1"
        />
        <Avatar name={name} color={color} size={56} />
      </div>
      <ColorPicker label="Tu color" value={color} onChange={onColor} />
    </div>
  )
}
