import { and, count, desc, eq, gte, type SQLWrapper, sql } from 'drizzle-orm'
import type { Database } from './database.ts'
import { salariesOn } from './employees.ts'
import { countries, currencies, employees, jobTitles } from './schema.ts'

// Only people with a salary in effect today count, so someone who has not started yet is left out.

/** Pay in each country, in its own currency, with the exchange rate needed to convert the total. */
export async function payPerCountry(db: Database, today: string) {
  const current = salariesOn(db, today)

  return db
    .select({
      country: countries.name,
      currency: {
        code: currencies.code,
        minorDigits: currencies.minorDigits,
        usdMicrosPerUnit: currencies.usdMicrosPerUnit,
      },
      rateAsOf: currencies.rateAsOf,
      ...payFigures(current.amountMinor),
    })
    .from(current)
    .innerJoin(employees, eq(employees.id, current.employeeId))
    .innerJoin(countries, eq(countries.code, employees.countryCode))
    .innerJoin(currencies, eq(currencies.code, current.currencyCode))
    .groupBy(countries.code, currencies.code)
    .orderBy(countries.name)
}

/** Pay for each job title in one country, in the currency of that country. */
export async function payPerJobTitle(db: Database, countryCode: string, today: string) {
  const current = salariesOn(db, today)

  return db
    .select({ jobTitle: jobTitles.name, currencyCode: current.currencyCode, ...payFigures(current.amountMinor) })
    .from(current)
    .innerJoin(employees, eq(employees.id, current.employeeId))
    .innerJoin(jobTitles, eq(jobTitles.id, employees.jobTitleId))
    .where(eq(employees.countryCode, countryCode))
    .groupBy(jobTitles.id, current.currencyCode)
    .orderBy(jobTitles.name)
}

/** How far from the median is worth a look. A starting guess: see docs/trade-offs.md. */
const percentLimit = 40
/** In a smaller group, the median says too little about what is normal. */
const smallestGroup = 5

/** People paid far above or below the median of their job title and country, furthest first, with the limits used. */
export async function findOutliers(db: Database, today: string) {
  const current = salariesOn(db, today)
  const groups = db
    .select({
      countryCode: employees.countryCode,
      jobTitleId: employees.jobTitleId,
      headcount: count().as('headcount'),
      median: medianOf(current.amountMinor).as('median'),
    })
    .from(current)
    .innerJoin(employees, eq(employees.id, current.employeeId))
    .groupBy(employees.countryCode, employees.jobTitleId)
    .having(gte(count(), smallestGroup))
    .as('pay_groups')
  const difference = sql`${current.amountMinor} - ${groups.median}`

  const outliers = await db
    .select({
      id: employees.id,
      fullName: employees.fullName,
      country: countries.name,
      jobTitle: jobTitles.name,
      currencyCode: current.currencyCode,
      salaryMinor: current.amountMinor,
      medianMinor: sql`round(${groups.median})`.mapWith(Number),
      headcount: groups.headcount,
      percentFromMedian: sql`round(100 * (${difference}) / ${groups.median}, 1)`.mapWith(Number),
    })
    .from(current)
    .innerJoin(employees, eq(employees.id, current.employeeId))
    .innerJoin(countries, eq(countries.code, employees.countryCode))
    .innerJoin(jobTitles, eq(jobTitles.id, employees.jobTitleId))
    .innerJoin(groups, and(eq(groups.countryCode, employees.countryCode), eq(groups.jobTitleId, employees.jobTitleId)))
    .where(sql`100 * abs(${difference}) > ${percentLimit} * ${groups.median}`)
    .orderBy(desc(sql`abs(${difference}) / ${groups.median}`), employees.id)

  return { percentLimit, smallestGroup, employees: outliers }
}

/** The median and average can fall between two minor units, so they are rounded, half up. */
function payFigures(amount: SQLWrapper) {
  return {
    headcount: count(),
    medianMinor: sql`round(${medianOf(amount)})`.mapWith(Number),
    averageMinor: sql`round(avg(${amount}))`.mapWith(Number),
    minMinor: sql`min(${amount})`.mapWith(Number),
    maxMinor: sql`max(${amount})`.mapWith(Number),
    totalMinor: sql`sum(${amount})`.mapWith(Number),
  }
}

/** The middle salary, or halfway between the two middle ones. Numeric, because it is exact. */
function medianOf(amount: SQLWrapper) {
  return sql`percentile_cont(0.5) within group (order by ${amount})::numeric`
}
