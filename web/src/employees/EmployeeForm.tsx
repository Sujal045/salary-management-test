import { type ReactNode, type SubmitEvent, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { type Choices, type Employee, Refusal } from '../api.ts'

type Props = {
  /** Left out for a new employee. The form then also asks for the country and the first salary. */
  employee?: Employee
  choices: Choices
  /** Why the last save failed. The rules, and so the messages for each field, live on the server only. */
  error: Error | null
  isSaving: boolean
  onSave: (values: FormData) => void
  onChange?: () => void
}

/** The browser keeps what is typed. It is read once, when the form is saved. */
export function EmployeeForm({ employee, choices, error, isSaving, onSave, onChange }: Props) {
  const [countryCode, setCountryCode] = useState(employee?.countryCode ?? '')
  const currencyCode = choices.countries.find((country) => country.code === countryCode)?.currencyCode
  const errors = error instanceof Refusal ? error.fields : {}
  const saveLabel = employee ? 'Save' : 'Add employee'

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    onSave(new FormData(event.currentTarget))
  }

  /** Connects an input to its label and its error, also for screen readers. */
  function input(name: string) {
    return { id: name, name, 'aria-invalid': name in errors, 'aria-describedby': `${name}-error` }
  }

  return (
    // noValidate, so that every message comes from the API and looks the same
    <form noValidate className="grid max-w-2xl gap-5 sm:grid-cols-2" onSubmit={submit} onChange={onChange}>
      <Field name="fullName" label="Full name" errors={errors}>
        <Input {...input('fullName')} defaultValue={employee?.fullName} />
      </Field>
      <Field name="email" label="Email" errors={errors}>
        <Input {...input('email')} type="email" defaultValue={employee?.email} />
      </Field>
      <Field name="departmentId" label="Department" errors={errors}>
        <NativeSelect {...input('departmentId')} className="w-full" defaultValue={employee?.departmentId}>
          <NativeSelectOption value="">Choose a department</NativeSelectOption>
          {choices.departments.map(({ id, name }) => (
            <NativeSelectOption key={id} value={id}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Field name="jobTitleId" label="Job title" errors={errors}>
        <NativeSelect {...input('jobTitleId')} className="w-full" defaultValue={employee?.jobTitleId}>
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
          {...input('countryCode')}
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
            <Input {...input('effectiveDate')} type="date" />
          </Field>
          <Field name="amount" label={currencyCode ? `Yearly salary in ${currencyCode}` : 'Yearly salary'} errors={errors}>
            <Input {...input('amount')} inputMode="decimal" />
          </Field>
        </>
      )}
      <div className="grid justify-items-start gap-3 sm:col-span-2">
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error instanceof Refusal ? error.message : 'The employee could not be saved. Please try again.'}
          </p>
        )}
        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Saving…' : saveLabel}
        </Button>
      </div>
    </form>
  )
}

type FieldProps = { name: string; label: string; errors: Record<string, string>; children: ReactNode }

function Field({ name, label, errors, children }: FieldProps) {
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
