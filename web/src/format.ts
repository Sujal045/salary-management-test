/** Shows the currency code, because "$" could mean the US or Canada. Cents appear only when there are any. */
export function formatMoney({ amountMinor, currencyCode }: { amountMinor: number; currencyCode: string }) {
  const format = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currencyCode,
    currencyDisplay: 'code',
    trailingZeroDisplay: 'stripIfInteger',
  })
  const { maximumFractionDigits } = format.resolvedOptions()

  // "8500050E-2" moves the decimal point in the text, because dividing would use floating point
  return format.format(`${amountMinor}E-${maximumFractionDigits}` as `${number}`)
}
