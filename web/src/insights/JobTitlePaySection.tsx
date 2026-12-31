import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { fetchJobTitlePay } from '../api.ts'
import { useChoices } from '../employees/useChoices.ts'
import { NotLoaded } from './NotLoaded.tsx'
import { PayTable } from './PayTable.tsx'

/** One country at a time, because amounts in different currencies cannot be compared. */
export function JobTitlePaySection() {
  const [params, setParams] = useSearchParams()
  const choices = useChoices()
  const country = params.get('country') ?? choices.data?.countries[0]?.code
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
          disabled={!choices.data}
          value={country}
          onChange={(event) => setParams({ country: event.target.value })}
        >
          {choices.data?.countries.map(({ code, name }) => (
            <NativeSelectOption key={code} value={code}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      {pay.data ? (
        <PayTable
          name="Pay by job title"
          groupedBy="Job title"
          rows={pay.data.jobTitles.map(({ jobTitle, ...figures }) => ({ group: jobTitle, ...figures }))}
        />
      ) : (
        <NotLoaded error={choices.error ?? pay.error} />
      )}
    </section>
  )
}
