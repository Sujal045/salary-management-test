import type { ReactNode, SubmitEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import type { Choices, Employee } from '../api.ts'

type Props = {
  employee: Employee
  choices: Choices
  /** The messages from the API, by the name of the field. The rules live on the server only. */
  errors: Record<string, string>
  isSaving: boolean
  onSave: (values: FormData) => void
  onChange: () => void
}

/** The browser keeps what is typed. It is read once, when the form is saved. */
export function EmployeeForm({ employee, choices, errors, isSaving, onSave, onChange }: Props) {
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
        <Input {...input('fullName')} defaultValue={employee.fullName} />
      </Field>
      <Field name="email" label="Email" errors={errors}>
        <Input {...input('email')} type="email" defaultValue={employee.email} />
      </Field>
      <Field name="countryCode" label="Country" errors={errors}>
        <NativeSelect {...input('countryCode')} className="w-full" defaultValue={employee.countryCode} disabled>
          {choices.countries.map(({ code, name }) => (
            <NativeSelectOption key={code} value={code}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Field name="departmentId" label="Department" errors={errors}>
        <NativeSelect {...input('departmentId')} className="w-full" defaultValue={employee.departmentId}>
          {choices.departments.map(({ id, name }) => (
            <NativeSelectOption key={id} value={id}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Field name="jobTitleId" label="Job title" errors={errors}>
        <NativeSelect {...input('jobTitleId')} className="w-full" defaultValue={employee.jobTitleId}>
          {choices.jobTitles.map(({ id, name }) => (
            <NativeSelectOption key={id} value={id}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Saving…' : 'Save'}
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
