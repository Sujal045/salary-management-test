/** Dates are written as YYYY-MM-DD, so comparing them as text puts them in date order. */
export type SalaryChange = {
  amountMinor: number
  effectiveDate: string
  reason: string
}

/** One message for each field that has a problem. Empty when the change is allowed. */
export type SalaryChangeErrors = Partial<Record<'amount' | 'effectiveDate' | 'reason', string>>

export function checkSalaryChange(change: SalaryChange, latestDate: string): SalaryChangeErrors {
  const errors: SalaryChangeErrors = {}

  if (change.amountMinor <= 0) errors.amount = 'Enter an amount greater than zero'

  if (change.effectiveDate < latestDate) {
    errors.effectiveDate = `Choose ${latestDate} or later, because the latest salary starts on that date`
  }

  if (change.reason.trim() === '') errors.reason = 'Enter a reason for the change'

  return errors
}
