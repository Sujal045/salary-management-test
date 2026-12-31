import { type SubmitEvent, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import type { Choices, Employee } from '../api.ts'
import { Field, fieldErrors, inputProps } from './Field.tsx'
import { SaveError } from './SaveError.tsx'

type Props = {
  /** Left out for a new employee. The form then also asks for the country and the first salary. */
  employee?: Employee
  choices: Choices
  /** Why the last save failed. */
  error: Error | null
  isSaving: boolean
  onSave: (values: FormData) => void
  onChange?: () => void
  onLoadLatest?: () => void
}

/** The browser keeps what is typed. It is read once, when the form is saved. */
export function EmployeeForm({ employee, choices, error, isSaving, onSave, onChange, onLoadLatest }: Props) {
  const [countryCode, setCountryCode] = useState(employee?.countryCode ?? '')
  const currencyCode = choices.countries.find((country) => country.code === countryCode)?.currencyCode
  const errors = fieldErrors(error)
  const saveLabel = employee ? 'Save' : 'Add employee'

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    onSave(new FormData(event.currentTarget))
  }

  return (
    // noValidate, so that every message comes from the API and looks the same
    <form noValidate className="grid max-w-2xl content-start gap-5 sm:grid-cols-2" onSubmit={submit} onChange={onChange}>
      <Field name="fullName" label="Full name" errors={errors}>
        <Input {...inputProps('fullName', errors)} defaultValue={employee?.fullName} />
      </Field>
      <Field name="email" label="Email" errors={errors}>
        <Input {...inputProps('email', errors)} type="email" defaultValue={employee?.email} />
      </Field>
      <Field name="departmentId" label="Department" errors={errors}>
        <NativeSelect {...inputProps('departmentId', errors)} className="w-full" defaultValue={employee?.departmentId}>
          <NativeSelectOption value="">Choose a department</NativeSelectOption>
          {choices.departments.map(({ id, name }) => (
            <NativeSelectOption key={id} value={id}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Field name="jobTitleId" label="Job title" errors={errors}>
        <NativeSelect {...inputProps('jobTitleId', errors)} className="w-full" defaultValue={employee?.jobTitleId}>
          <NativeSelectOption value="">Choose a job title</NativeSelectOption>
          {choices.jobTitles.map(({ id, name }) => (
            <NativeSelectOption key={id} value={id}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Field name="countryCode" label="Country" errors={errors}>
        <NativeSelect
          {...inputProps('countryCode', errors)}
          className="w-full"
          value={countryCode}
          onChange={(event) => setCountryCode(event.target.value)}
          // The salary history is in the currency of this country
          disabled={employee !== undefined}
        >
          <NativeSelectOption value="">Choose a country</NativeSelectOption>
          {choices.countries.map(({ code, name }) => (
            <NativeSelectOption key={code} value={code}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      {!employee && (
        <>
          <Field name="effectiveDate" label="Start date" errors={errors}>
            <Input {...inputProps('effectiveDate', errors)} type="date" />
          </Field>
          <Field name="amount" label={currencyCode ? `Yearly salary in ${currencyCode}` : 'Yearly salary'} errors={errors}>
            <Input {...inputProps('amount', errors)} inputMode="decimal" />
          </Field>
        </>
      )}
      <div className="grid justify-items-start gap-3 sm:col-span-2">
        <SaveError error={error} onLoadLatest={onLoadLatest} />
        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Saving…' : saveLabel}
        </Button>
      </div>
    </form>
  )
}
