import { namesFor } from './names.ts'
import { createRandom, type Random } from './random.ts'
import { countries, currencies, jobTitles } from './reference-data.ts'

type Options = {
  count: number
  /** The same seed always gives the same employees. */
  seed: number
  today: string
}

export function generateEmployees({ count, seed, today }: Options) {
  const random = createRandom(seed)

  return Array.from({ length: count }, (_, index) => {
    const country = random.pickWeighted(countries)
    const jobTitle = random.pickWeighted(jobTitles)
    const { firstNames, lastNames } = namesFor(country.code)
    const firstName = random.pick(firstNames)
    const lastName = random.pick(lastNames)

    return {
      fullName: `${firstName} ${lastName}`,
      // The number keeps emails different. The .example ending is reserved, so no mail can reach anyone.
      email: `${plain(firstName)}.${plain(lastName)}.${index + 1}@acme.example`,
      countryCode: country.code,
      department: jobTitle.department,
      jobTitle: jobTitle.name,
      salaries: generateSalaries(random, country, jobTitle, today),
    }
  })
}

type Country = (typeof countries)[number]
type JobTitle = (typeof jobTitles)[number]

/** All salary records of one person, oldest first. */
function generateSalaries(random: Random, country: Country, jobTitle: JobTitle, today: string) {
  // About 1 in 100 is paid far outside the normal range, so the insights have something to find
  const factor = random.chance(0.01) ? random.pick([0.5, 1.6]) : random.between(0.8, 1.2)
  const currentPay = jobTitle.usPay * country.payLevel * factor

  function salary(pay: number, effectiveDate: string, reason: string) {
    const { minorDigits } = currencies.find((currency) => currency.code === country.currencyCode)!
    const amount = Math.round(pay / country.roundTo) * country.roundTo

    return { amountMinor: amount * 10 ** minorDigits, currencyCode: country.currencyCode, effectiveDate, reason }
  }

  const startsLater = random.chance(0.005)
  if (startsLater) return [salary(currentPay, addDays(today, random.whole(1, 90)), 'Hired')]

  const daysEmployed = random.whole(0, 3_650)
  const hireDate = addDays(today, -daysEmployed)
  const yearsEmployed = Math.floor(daysEmployed / 365)
  const raiseCount = Math.min(yearsEmployed, random.whole(0, 3))

  // Work back from the current pay, so earlier salaries are 4% lower each time
  const salaries = [salary(currentPay / 1.04 ** raiseCount, hireDate, 'Hired')]
  for (let raise = 1; raise <= raiseCount; raise++) {
    const date = addDays(hireDate, 365 * (yearsEmployed - raiseCount + raise))
    const reason = random.chance(0.15) ? 'Promotion' : 'Annual review'
    salaries.push(salary(currentPay / 1.04 ** (raiseCount - raise), date, reason))
  }

  const hasPlannedRaise = random.chance(0.03)
  if (hasPlannedRaise) {
    salaries.push(salary(currentPay * 1.05, addDays(today, random.whole(1, 180)), 'Annual review'))
  }

  return salaries
}

function addDays(date: string, days: number) {
  const result = new Date(`${date}T00:00:00Z`)
  result.setUTCDate(result.getUTCDate() + days)

  return result.toISOString().slice(0, 10)
}

/** Turns "Jürgen" into "jurgen". */
function plain(name: string) {
  return name.normalize('NFD').replace(/\p{Mark}/gu, '').toLowerCase()
}
