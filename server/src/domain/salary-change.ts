/** Dates are written as YYYY-MM-DD, so comparing them as text puts them in date order. */
export type SalaryChange = {
  amountMinor: number
  effectiveDate: string
  reason: string
}

/** One message for each field that has a problem. Empty when the change is allowed. */
export type SalaryChangeErrors = Partial<Record<'amount' | 'effectiveDate' | 'reason', string>>

/** @param existingDates effective dates of all the employee's salary records, planned ones included */
export function checkSalaryChange(
  change: SalaryChange,
  existingDates: string[],
  today: string,
): SalaryChangeErrors {
  const errors: SalaryChangeErrors = {}
  const currentDate = currentSalaryDate(existingDates, today)
  const firstDate = existingDates.toSorted()[0]

  if (change.amountMinor <= 0) errors.amount = 'Enter an amount greater than zero'

  if (currentDate && change.effectiveDate <= currentDate) {
    errors.effectiveDate = `Choose a date after ${currentDate}, when the current salary started`
  } else if (!currentDate && firstDate && change.effectiveDate <= firstDate) {
    errors.effectiveDate = `Choose a date after ${firstDate}, when the first salary starts`
  } else if (change.effectiveDate > oneYearAfter(today)) {
    errors.effectiveDate = 'Choose a date no more than 12 months from today'
  } else if (existingDates.includes(change.effectiveDate)) {
    errors.effectiveDate = `Choose another date, because a salary change is already planned for ${change.effectiveDate}`
  }

  if (change.reason.trim() === '') errors.reason = 'Enter a reason for the change'

  return errors
}

/** The same rule as salariesOn in db/employees.ts. A test checks that they agree. */
export function currentSalaryDate(dates: string[], today: string) {
  return dates.filter((date) => date <= today).sort().at(-1)
}

function oneYearAfter(date: string) {
  return `${Number(date.slice(0, 4)) + 1}${date.slice(4)}`
}
