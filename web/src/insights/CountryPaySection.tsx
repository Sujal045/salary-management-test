import { useQuery } from '@tanstack/react-query'
import { type CountryPay, fetchCountryPay } from '../api.ts'
import { formatMoney } from '../format.ts'
import { NotLoaded } from '../NotLoaded.tsx'
import { PayTable } from './PayTable.tsx'

export function CountryPaySection() {
  const pay = useQuery({ queryKey: ['insights', 'countries'], queryFn: fetchCountryPay })

  return (
    <section className="grid gap-3">
      <h2 className="text-lg font-semibold">Pay by country</h2>
      {pay.data ? <CountryPayFigures pay={pay.data} /> : <NotLoaded what="figures" queries={[pay]} />}
    </section>
  )
}

function CountryPayFigures({ pay }: { pay: CountryPay }) {
  if (pay.countries.length === 0) return <p>Nobody has a salary yet.</p>

  return (
    <>
      <p className="text-sm">{describeTotal(pay)}</p>
      <PayTable
        name="Pay by country"
        groupedBy="Country"
        rows={pay.countries.map(({ country, ...figures }) => ({ group: country, ...figures }))}
      />
    </>
  )
}

function describeTotal({ headcount, totalUsdMinor, ratesAsOf }: CountryPay) {
  const total = formatMoney({ amountMinor: totalUsdMinor, currencyCode: 'USD' })
  const people = headcount.toLocaleString('en-US')
  return `${total} a year for ${people} people. Converted with fixed exchange rates of ${ratesAsOf}.`
}
