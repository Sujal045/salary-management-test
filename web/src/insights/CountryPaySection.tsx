import { useQuery } from '@tanstack/react-query'
import { type CountryPay, fetchCountryPay } from '../api.ts'
import { formatMoney } from '../format.ts'
import { NotLoaded } from './NotLoaded.tsx'
import { PayTable } from './PayTable.tsx'

export function CountryPaySection() {
  const pay = useQuery({ queryKey: ['insights', 'countries'], queryFn: fetchCountryPay })

  return (
    <section className="grid gap-3">
      <h2 className="text-lg font-semibold">Pay by country</h2>
      {pay.data ? (
        <>
          <p className="text-sm">{describeTotal(pay.data)}</p>
          <PayTable
            name="Pay by country"
            groupedBy="Country"
            rows={pay.data.countries.map(({ country, ...figures }) => ({ group: country, ...figures }))}
          />
        </>
      ) : (
        <NotLoaded error={pay.error} />
      )}
    </section>
  )
}

function describeTotal({ headcount, totalUsdMinor, ratesAsOf }: CountryPay) {
  const total = formatMoney({ amountMinor: totalUsdMinor, currencyCode: 'USD' })
  const people = headcount.toLocaleString('en-US')
  return `${total} a year for ${people} people. Converted with fixed exchange rates of ${ratesAsOf}.`
}
