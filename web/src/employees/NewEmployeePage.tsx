import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { addEmployee } from '../api.ts'
import { EmployeeForm } from './EmployeeForm.tsx'
import { useChoices } from './useChoices.ts'

export function NewEmployeePage() {
  const navigate = useNavigate()
  const choices = useChoices()
  const add = useMutation({
    mutationFn: (values: FormData) =>
      addEmployee({
        fullName: values.get('fullName') as string,
        email: values.get('email') as string,
        countryCode: values.get('countryCode') as string,
        departmentId: Number(values.get('departmentId')),
        jobTitleId: Number(values.get('jobTitleId')),
        amount: values.get('amount') as string,
        effectiveDate: values.get('effectiveDate') as string,
      }),
    // Replaces the form, so the back button goes to the list and not to a filled-in form
    onSuccess: (added) => navigate(`/employees/${added.id}`, { replace: true }),
  })

  if (choices.isError) return <p role="alert">The form could not be loaded. Refresh the page to try again.</p>
  if (!choices.data) return <p role="status">Loading the form…</p>

  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">Add employee</h1>
      <EmployeeForm
        choices={choices.data}
        error={add.error}
        isSaving={add.isPending}
        onSave={(values) => add.mutate(values)}
      />
    </>
  )
}
