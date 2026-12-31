import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { fetchOutliers, type Outliers } from '../api.ts'
import { NotLoaded } from '../NotLoaded.tsx'
import { MoneyCell } from './PayTable.tsx'

export function OutliersSection() {
  const outliers = useQuery({ queryKey: ['insights', 'outliers'], queryFn: fetchOutliers })

  return (
    <section className="grid gap-3">
      <h2 className="text-lg font-semibold">Far from the median</h2>
      {outliers.data ? <OutlierList {...outliers.data} /> : <NotLoaded what="figures" queries={[outliers]} />}
    </section>
  )
}

function OutlierList({ percentLimit, smallestGroup, employees }: Outliers) {
  return (
    <>
      <p className="max-w-3xl text-sm">
        {`People paid more than ${percentLimit}% above or below the median for their job title and country. ` +
          `Groups of fewer than ${smallestGroup} people are left out. ` +
          'This is a reason to look, not proof that a salary is wrong.'}
      </p>
      {employees.length === 0 ? <p>Nobody is that far from the median.</p> : <OutlierTable employees={employees} />}
    </>
  )
}

function OutlierTable({ employees }: { employees: Outliers['employees'] }) {
  return (
    <Table aria-label="Far from the median">
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Country</TableHead>
          <TableHead>Job title</TableHead>
          <TableHead className="text-right">Salary</TableHead>
          <TableHead className="text-right">Median</TableHead>
          <TableHead className="text-right">Difference</TableHead>
          <TableHead className="text-right">People compared</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {employees.map((employee) => (
          <TableRow key={employee.id}>
            <TableCell className="font-medium">
              <Link to={`/employees/${employee.id}`} className="hover:underline">
                {employee.fullName}
              </Link>
            </TableCell>
            <TableCell>{employee.country}</TableCell>
            <TableCell>{employee.jobTitle}</TableCell>
            <MoneyCell amountMinor={employee.salaryMinor} currencyCode={employee.currencyCode} />
            <MoneyCell amountMinor={employee.medianMinor} currencyCode={employee.currencyCode} />
            <TableCell className="text-right tabular-nums">{formatDifference(employee.percentFromMedian)}</TableCell>
            <TableCell className="text-right tabular-nums">{employee.headcount.toLocaleString('en-US')}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** Always with a sign, so above and below are easy to tell apart. */
function formatDifference(percent: number) {
  return `${percent > 0 ? '+' : ''}${percent.toFixed(1)}%`
}
