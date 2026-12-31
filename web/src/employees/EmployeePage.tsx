import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router'
import { type Employee, fetchEmployee, Refusal, saveEmployee } from '../api.ts'
import { EmployeeForm } from './EmployeeForm.tsx'
import { SalarySection } from './SalarySection.tsx'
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
  const [reloads, setReloads] = useState(0)

  /** Safe for the other form too: the save would have been refused if anyone else had changed something. */
  function showSaved(saved: Employee) {
    queryClient.setQueryData(['employee', id], saved)
  }

  const save = useMutation({
    mutationFn: (values: FormData) =>
      saveEmployee(Number(id), {
        version: employee.data!.version,
        fullName: values.get('fullName') as string,
        email: values.get('email') as string,
        departmentId: Number(values.get('departmentId')),
        jobTitleId: Number(values.get('jobTitleId')),
      }),
    onSuccess: showSaved,
  })

  /** Starts both forms again with the latest details. When loading fails, everything stays as it was. */
  async function loadLatest() {
    const { isSuccess } = await employee.refetch()
    if (isSuccess) {
      save.reset()
      setReloads(reloads + 1)
    }
    return isSuccess
  }

  if (!employee.data || !choices.data) {
    const failed = employee.error ?? choices.error
    if (!failed) return <p role="status">Loading employee…</p>
    return <p role="alert">{failed instanceof Refusal ? failed.message : 'The employee could not be loaded.'}</p>
  }

  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">{employee.data.fullName}</h1>
      <div className="grid gap-12 lg:grid-cols-2">
        <SalarySection employee={employee.data} onSaved={showSaved} onLoadLatest={loadLatest} />
        <section>
          <h2 className="mb-4 text-lg font-semibold">Details</h2>
          <EmployeeForm
            // Not the version: a salary change raises it too, and must not empty this form
            key={reloads}
            employee={employee.data}
            choices={choices.data}
            error={save.error}
            isSaving={save.isPending}
            onSave={(values) => save.mutate(values)}
            onChange={() => save.isSuccess && save.reset()}
            onLoadLatest={() => void loadLatest()}
          />
          {save.isSuccess && (
            <p role="status" className="mt-3 text-sm">
              Saved
            </p>
          )}
        </section>
      </div>
    </>
  )
}
