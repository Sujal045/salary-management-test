import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { fetchEmployee, Refusal, saveEmployee } from '../api.ts'
import { EmployeeForm } from './EmployeeForm.tsx'
import { useChoices } from './useChoices.ts'

export function EmployeePage() {
  const id = useParams().id!
  const queryClient = useQueryClient()
  const choices = useChoices()
  const employee = useQuery({
    queryKey: ['employee', id],
    queryFn: () => fetchEmployee(id),
    // Loaded fresh when the page opens, and never reloaded behind HR's back: that would pair the
    // typed values with a newer version, and the save would silently undo someone else's change.
    staleTime: Infinity,
    gcTime: 0,
  })
  const save = useMutation({
    mutationFn: (values: FormData) =>
      saveEmployee(Number(id), {
        version: employee.data!.version,
        fullName: values.get('fullName') as string,
        email: values.get('email') as string,
        departmentId: Number(values.get('departmentId')),
        jobTitleId: Number(values.get('jobTitleId')),
      }),
    onSuccess: (saved) => queryClient.setQueryData(['employee', id], saved),
  })

  async function loadLatest() {
    await employee.refetch()
    save.reset()
  }

  const failed = employee.error ?? choices.error
  if (failed) {
    return <p role="alert">{failed instanceof Refusal ? failed.message : 'The employee could not be loaded.'}</p>
  }
  if (!employee.data || !choices.data) return <p role="status">Loading employee…</p>

  const isConflict = save.error instanceof Refusal && save.error.code === 'conflict'

  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">{employee.data.fullName}</h1>
      <EmployeeForm
        // A new version starts a new form, filled in with the saved values
        key={employee.data.version}
        employee={employee.data}
        choices={choices.data}
        error={save.error}
        isSaving={save.isPending}
        onSave={(values) => save.mutate(values)}
        onChange={() => save.isSuccess && save.reset()}
      />
      {save.isSuccess && (
        <p role="status" className="mt-3 text-sm">
          Saved
        </p>
      )}
      {isConflict && (
        <Button variant="outline" className="mt-3" onClick={() => void loadLatest()}>
          Load the latest details
        </Button>
      )}
    </>
  )
}
