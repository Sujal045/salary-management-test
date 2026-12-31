import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { fetchChoices, fetchEmployee, Refusal, saveEmployee } from '../api.ts'
import { EmployeeForm } from './EmployeeForm.tsx'

export function EmployeePage() {
  const id = useParams().id!
  const queryClient = useQueryClient()
  const choices = useQuery({ queryKey: ['choices'], queryFn: fetchChoices, staleTime: Infinity })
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

  const refusal = save.error instanceof Refusal ? save.error : undefined

  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">{employee.data.fullName}</h1>
      <EmployeeForm
        // A new version starts a new form, filled in with the saved values
        key={employee.data.version}
        employee={employee.data}
        choices={choices.data}
        errors={refusal?.fields ?? {}}
        isSaving={save.isPending}
        onSave={(values) => save.mutate(values)}
        onChange={() => save.isSuccess && save.reset()}
      />
      <div className="mt-4 text-sm">
        {save.isSuccess && <p role="status">Saved</p>}
        {save.isError && (
          <p role="alert" className="text-destructive">
            {refusal?.message ?? 'The changes could not be saved. Please try again.'}
          </p>
        )}
        {refusal?.code === 'conflict' && (
          <Button variant="outline" className="mt-2" onClick={() => void loadLatest()}>
            Load the latest details
          </Button>
        )}
      </div>
    </>
  )
}
