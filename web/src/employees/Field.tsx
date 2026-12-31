import type { ReactNode } from 'react'
import { Refusal } from '../api.ts'

/** The messages from the API, by the name of the field. The rules live on the server only. */
export type FieldErrors = Record<string, string>

export function fieldErrors(error: Error | null): FieldErrors {
  return error instanceof Refusal ? error.fields : {}
}

/** Connects an input to its label and its error, also for screen readers. */
export function inputProps(name: string, errors: FieldErrors) {
  return { id: name, name, 'aria-invalid': name in errors, 'aria-describedby': `${name}-error` }
}

type Props = { name: string; label: string; errors: FieldErrors; children: ReactNode }

export function Field({ name, label, errors, children }: Props) {
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      {children}
      <p id={`${name}-error`} className="text-sm text-destructive">
        {errors[name]}
      </p>
    </div>
  )
}
