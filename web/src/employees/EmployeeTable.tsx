import { ArrowDown, ArrowUp } from 'lucide-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { EmployeeList } from '../api.ts'
import { formatMoney } from '../format.ts'

type Sorting = {
  sort: string
  direction: 'asc' | 'desc'
  onSort: (column: string) => void
}

type Props = Sorting & {
  employees: EmployeeList['employees']
  /** True while these are still the rows of the previous page. */
  isStale: boolean
}

export function EmployeeTable({ employees, isStale, ...sorting }: Props) {
  return (
    <Table className={isStale ? 'opacity-50' : ''}>
      <TableHeader>
        <TableRow>
          <SortableHead column="name" label="Name" {...sorting} />
          <TableHead>Email</TableHead>
          <SortableHead column="country" label="Country" {...sorting} />
          <SortableHead column="department" label="Department" {...sorting} />
          <SortableHead column="jobTitle" label="Job title" {...sorting} />
          <TableHead className="text-right">Current salary</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {employees.map((employee) => (
          <TableRow key={employee.id}>
            <TableCell className="font-medium">{employee.fullName}</TableCell>
            <TableCell className="text-muted-foreground">{employee.email}</TableCell>
            <TableCell>{employee.country}</TableCell>
            <TableCell>{employee.department}</TableCell>
            <TableCell>{employee.jobTitle}</TableCell>
            <TableCell className="text-right tabular-nums">
              {employee.currentSalary ? (
                formatMoney(employee.currentSalary)
              ) : (
                <span className="text-muted-foreground">Not started yet</span>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function SortableHead({ column, label, sort, direction, onSort }: Sorting & { column: string; label: string }) {
  const isSorted = column === sort
  const Arrow = direction === 'asc' ? ArrowUp : ArrowDown

  return (
    <TableHead aria-sort={isSorted ? (direction === 'asc' ? 'ascending' : 'descending') : undefined}>
      <button
        type="button"
        className="inline-flex cursor-pointer items-center gap-1 hover:text-primary"
        onClick={() => onSort(column)}
      >
        {label}
        {isSorted && <Arrow className="size-3.5" aria-hidden />}
      </button>
    </TableHead>
  )
}
