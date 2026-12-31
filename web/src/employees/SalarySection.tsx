import { useMutation } from '@tanstack/react-query'
import { changeSalary, type Employee } from '../api.ts'
import { formatMoney } from '../format.ts'
import { SalaryChangeForm } from './SalaryChangeForm.tsx'
import { SalaryHistory } from './SalaryHistory.tsx'

type Props = {
  employee: Employee
  onSaved: (employee: Employee) => void
  /** Resolves to false when the latest details could not be loaded. */
  onLoadLatest: () => Promise<boolean>
}

export function SalarySection({ employee, onSaved, onLoadLatest }: Props) {
  const { currentSalary, salaryHistory } = employee
  // The current salary is the latest one that has started, so every later one is planned.
  // The server decided that with its own date, so the clock of HR's computer does not matter.
  const planned = salaryHistory.filter((salary) => !currentSalary || salary.effectiveDate > currentSalary.effectiveDate)

  const change = useMutation({
    mutationFn: (values: FormData) =>
      changeSalary(employee.id, {
        version: employee.version,
        amount: values.get('amount') as string,
        effectiveDate: values.get('effectiveDate') as string,
        reason: values.get('reason') as string,
      }),
    onSuccess: (result) => onSaved(result.employee),
  })

  async function loadLatest() {
    if (await onLoadLatest()) change.reset()
  }

  return (
    <section className="grid content-start gap-6">
      <div>
        <h2 className="text-lg font-semibold">Salary</h2>
        <p className="text-2xl tabular-nums">{currentSalary ? formatMoney(currentSalary) : 'Not started yet'}</p>
      </div>
      <SalaryHistory salaries={salaryHistory} planned={planned} current={currentSalary} />
      <SalaryChangeForm
        // A new record in the history starts an empty form
        key={salaryHistory.length}
        currencyCode={salaryHistory[0]!.currencyCode}
        planned={planned}
        error={change.error}
        isSaving={change.isPending}
        onSave={(values) => change.mutate(values)}
        onChange={() => change.isSuccess && change.reset()}
        onLoadLatest={() => void loadLatest()}
      />
      {change.isSuccess && (
        <p role="status" className="text-sm">
          Salary change saved
        </p>
      )}
    </section>
  )
}
