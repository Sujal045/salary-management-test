import { type SubmitEvent, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Salary } from '../api.ts'
import { formatMoney } from '../format.ts'
import { Field, fieldErrors, inputProps } from './Field.tsx'
import { SaveError } from './SaveError.tsx'

type Props = {
  currencyCode: string
  /** Salaries that have not started yet, newest first. */
  planned: Salary[]
  error: Error | null
  isSaving: boolean
  onSave: (values: FormData) => void
  onChange: () => void
  onLoadLatest: () => void
}

export function SalaryChangeForm({ currencyCode, planned, error, isSaving, onSave, onChange, onLoadLatest }: Props) {
  const [effectiveDate, setEffectiveDate] = useState('')
  const errors = fieldErrors(error)
  // The first planned salary after the chosen date is the one that will replace this change
  const next = planned.findLast((salary) => effectiveDate !== '' && salary.effectiveDate > effectiveDate)

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    onSave(new FormData(event.currentTarget))
  }

  return (
    <form noValidate className="grid gap-5 sm:grid-cols-2" onSubmit={submit} onChange={onChange}>
      <h3 className="font-medium sm:col-span-2">Change salary</h3>
      <Field name="amount" label={`New yearly salary in ${currencyCode}`} errors={errors}>
        <Input {...inputProps('amount', errors)} inputMode="decimal" />
      </Field>
      <Field name="effectiveDate" label="Effective date" errors={errors}>
        <Input
          {...inputProps('effectiveDate', errors)}
          type="date"
          value={effectiveDate}
          onChange={(event) => setEffectiveDate(event.target.value)}
        />
      </Field>
      <div className="sm:col-span-2">
        <Field name="reason" label="Reason" errors={errors}>
          <Input {...inputProps('reason', errors)} />
        </Field>
      </div>
      {/* A warning only. HR can still save */}
      <div role="status" className="empty:hidden sm:col-span-2">
        {next && (
          <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-900">
            {`A change to ${formatMoney(next)} is already planned for ${next.effectiveDate}. It will replace this salary on that date.`}
          </p>
        )}
      </div>
      <div className="grid justify-items-start gap-3 sm:col-span-2">
        <SaveError error={error} onLoadLatest={onLoadLatest} />
        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Saving…' : 'Save salary change'}
        </Button>
      </div>
    </form>
  )
}
