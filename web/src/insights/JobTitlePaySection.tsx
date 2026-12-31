import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { fetchJobTitlePay, type JobTitlePay } from '../api.ts'
import { useChoices } from '../employees/useChoices.ts'
import { NotLoaded } from '../NotLoaded.tsx'
import { PayTable } from './PayTable.tsx'

/** One country at a time, because amounts in different currencies cannot be compared. */
export function JobTitlePaySection() {
  const [params, setParams] = useSearchParams()
  const choices = useChoices()
  const countries = choices.data?.countries
  // The first country when the address names none, or one we do not know
  const country = (countries?.find(({ code }) => code === params.get('country')) ?? countries?.[0])?.code
  const pay = useQuery({
    queryKey: ['insights', 'job-titles', country],
    queryFn: () => fetchJobTitlePay(country!),
    enabled: country !== undefined,
  })

  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">Pay by job title</h2>
        <NativeSelect
          aria-label="Country"
          disabled={!countries}
          value={country}
          onChange={(event) => setParams({ country: event.target.value })}
        >
          {countries?.map(({ code, name }) => (
            <NativeSelectOption key={code} value={code}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      {pay.data ? <JobTitleFigures {...pay.data} /> : <NotLoaded what="figures" queries={[choices, pay]} />}
    </section>
  )
}

function JobTitleFigures({ jobTitles }: JobTitlePay) {
  if (jobTitles.length === 0) return <p>Nobody has a salary in this country yet.</p>

  return (
    <PayTable
      name="Pay by job title"
      groupedBy="Job title"
      rows={jobTitles.map(({ jobTitle, ...figures }) => ({ group: jobTitle, ...figures }))}
    />
  )
}
