import { CountryPaySection } from './CountryPaySection.tsx'
import { JobTitlePaySection } from './JobTitlePaySection.tsx'
import { OutliersSection } from './OutliersSection.tsx'

/** Each part loads on its own, so a slow or failing one does not hold back the others. */
export function InsightsPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Insights</h1>
      <p className="mt-1 mb-8 text-sm text-muted-foreground">
        Yearly salaries in effect today. People who have not started yet are not counted.
      </p>
      <div className="grid gap-12">
        <CountryPaySection />
        <JobTitlePaySection />
        <OutliersSection />
      </div>
    </>
  )
}
