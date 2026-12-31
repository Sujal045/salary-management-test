import type { Database } from '../db/database.ts'
import { payPerCountry } from '../db/insights.ts'
import { convertToUsd, totalInUsd } from '../domain/conversion.ts'

/** Pay in each country in local currency, and what the whole organization pays in USD. */
export async function payByCountry(db: Database, today: string) {
  const rows = await payPerCountry(db, today)

  return {
    headcount: rows.reduce((sum, row) => sum + row.headcount, 0),
    totalUsdMinor: totalInUsd(rows.map((row) => ({ amountMinor: row.totalMinor, currency: row.currency }))).amountMinor,
    /** The oldest rate used, so the page never claims the total is fresher than it is. */
    ratesAsOf: rows.map((row) => row.rateAsOf).sort()[0] ?? null,
    countries: rows.map(({ currency, rateAsOf: _rateAsOf, ...figures }) => ({
      ...figures,
      currencyCode: currency.code,
      totalUsdMinor: convertToUsd(figures.totalMinor, currency).amountMinor,
    })),
  }
}
