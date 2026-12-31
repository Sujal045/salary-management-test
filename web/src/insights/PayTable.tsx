import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { JobTitlePay } from '../api.ts'
import { formatMoney } from '../format.ts'

type Figures = Omit<JobTitlePay['jobTitles'][number], 'jobTitle'>

type Props = {
  name: string
  groupedBy: string
  /** The total in USD is only there when the rows have different currencies. */
  rows: (Figures & { group: string; totalUsdMinor?: number })[]
}

/** The median comes before the average, because a few very high salaries pull the average up. */
export function PayTable({ name, groupedBy, rows }: Props) {
  const hasUsd = rows.some((row) => row.totalUsdMinor !== undefined)

  return (
    <Table aria-label={name}>
      <TableHeader>
        <TableRow>
          <TableHead>{groupedBy}</TableHead>
          <TableHead className="text-right">People</TableHead>
          <TableHead className="text-right">Median</TableHead>
          <TableHead className="text-right">Average</TableHead>
          <TableHead className="text-right">Lowest</TableHead>
          <TableHead className="text-right">Highest</TableHead>
          <TableHead className="text-right">Yearly total</TableHead>
          {hasUsd && <TableHead className="text-right">Yearly total in USD</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(({ group, headcount, currencyCode, totalUsdMinor, ...amounts }) => (
          <TableRow key={group}>
            <TableCell className="font-medium">{group}</TableCell>
            <TableCell className="text-right tabular-nums">{headcount.toLocaleString('en-US')}</TableCell>
            <MoneyCell amountMinor={amounts.medianMinor} currencyCode={currencyCode} />
            <MoneyCell amountMinor={amounts.averageMinor} currencyCode={currencyCode} />
            <MoneyCell amountMinor={amounts.minMinor} currencyCode={currencyCode} />
            <MoneyCell amountMinor={amounts.maxMinor} currencyCode={currencyCode} />
            <MoneyCell amountMinor={amounts.totalMinor} currencyCode={currencyCode} />
            {totalUsdMinor !== undefined && <MoneyCell amountMinor={totalUsdMinor} currencyCode="USD" />}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function MoneyCell(money: { amountMinor: number; currencyCode: string }) {
  return <TableCell className="text-right tabular-nums">{formatMoney(money)}</TableCell>
}
