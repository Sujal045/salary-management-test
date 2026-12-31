import { type SubmitEvent, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { NotLoaded } from '../NotLoaded.tsx'
import { useChoices } from './useChoices.ts'

/** The names used in the address, which are also the names the API uses. */
export const filterNames = ['search', 'country', 'departmentId', 'jobTitleId'] as const
export type FilterName = (typeof filterNames)[number]

export function hasFilters(params: URLSearchParams) {
  return filterNames.some((name) => params.get(name))
}

type Props = {
  params: URLSearchParams
  /** An empty value removes the filter. */
  onFilter: (name: FilterName, value: string) => void
  onClear: () => void
}

export function EmployeeFilters({ params, onFilter, onClear }: Props) {
  const choices = useChoices()
  const countries = choices.data?.countries.map(({ code, name }) => ({ value: code, name }))
  const departments = choices.data?.departments.map(({ id, name }) => ({ value: String(id), name }))
  const jobTitles = choices.data?.jobTitles.map(({ id, name }) => ({ value: String(id), name }))

  function filterProps(name: FilterName) {
    return { value: params.get(name) ?? '', onChoose: (value: string) => onFilter(name, value) }
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <SearchBox search={params.get('search') ?? ''} onSearch={(text) => onFilter('search', text)} />
      <Filter label="Country" all="All countries" options={countries} {...filterProps('country')} />
      <Filter label="Department" all="All departments" options={departments} {...filterProps('departmentId')} />
      <Filter label="Job title" all="All job titles" options={jobTitles} {...filterProps('jobTitleId')} />
      {hasFilters(params) && (
        <Button variant="ghost" onClick={onClear}>
          Clear filters
        </Button>
      )}
      {choices.isError && <NotLoaded what="filters" queries={[choices]} />}
    </div>
  )
}

/** Searches on Enter or the button, not on every letter, so one search is one request. */
function SearchBox({ search, onSearch }: { search: string; onSearch: (text: string) => void }) {
  const input = useRef<HTMLInputElement>(null)

  // Shows what the address says, also after the back button or "Clear filters"
  useEffect(() => {
    input.current!.value = search
  }, [search])

  function submit(event: SubmitEvent) {
    event.preventDefault()
    onSearch(input.current!.value.trim())
  }

  return (
    <form role="search" className="flex gap-2" onSubmit={submit}>
      <Input ref={input} type="search" className="w-56" placeholder="Name or email" aria-label="Search by name or email" />
      <Button type="submit" variant="outline">
        Search
      </Button>
    </form>
  )
}

type FilterProps = {
  label: string
  /** The option that removes the filter. */
  all: string
  /** Undefined while the choices are still loading. */
  options: { value: string; name: string }[] | undefined
  value: string
  onChoose: (value: string) => void
}

function Filter({ label, all, options, value, onChoose }: FilterProps) {
  return (
    <NativeSelect aria-label={label} disabled={!options} value={value} onChange={(event) => onChoose(event.target.value)}>
      <NativeSelectOption value="">{all}</NativeSelectOption>
      {options?.map((option) => (
        <NativeSelectOption key={option.value} value={option.value}>
          {option.name}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  )
}
