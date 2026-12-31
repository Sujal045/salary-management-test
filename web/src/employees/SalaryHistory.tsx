import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Salary } from '../api.ts'
import { formatMoney } from '../format.ts'

type Props = {
  /** Newest first. */
  salaries: Salary[]
  planned: Salary[]
  current: Salary | null
}

export function SalaryHistory({ salaries, planned, current }: Props) {
  // An employee never has two salaries on the same date
  const plannedDates = planned.map((salary) => salary.effectiveDate)

  return (
    <Table aria-label="Salary history">
      <TableHeader>
        <TableRow>
          <TableHead>From</TableHead>
          <TableHead className="text-right">Yearly salary</TableHead>
          <TableHead>Reason</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {salaries.map((salary) => (
          <TableRow key={salary.effectiveDate}>
            <TableCell className="tabular-nums">{salary.effectiveDate}</TableCell>
            <TableCell className="text-right tabular-nums">{formatMoney(salary)}</TableCell>
            <TableCell className="whitespace-normal">{salary.reason}</TableCell>
            <TableCell>
              {plannedDates.includes(salary.effectiveDate) && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">Planned</span>
              )}
              {salary.effectiveDate === current?.effectiveDate && (
                <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">Current</span>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
