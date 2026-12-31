import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { fetchEmployees } from '../api.ts'
import { EmployeeFilters, type FilterName, filterNames } from './EmployeeFilters.tsx'
import { EmployeeTable } from './EmployeeTable.tsx'
import { Pager } from './Pager.tsx'

const pageSize = 25

/** The page, sorting, search and filters live in the address, so refresh, bookmarks and the back button work. */
export function EmployeesPage() {
  const [params, setParams] = useSearchParams()
  const page = Number(params.get('page') ?? 1)
  const sort = params.get('sort') ?? 'name'
  const direction = params.get('direction') === 'desc' ? 'desc' : 'asc'

  // The address uses the same names as the API, so it is passed on as it is
  const query = new URLSearchParams(params)
  query.set('pageSize', String(pageSize))
  const list = useQuery({
    queryKey: ['employees', query.toString()],
    queryFn: () => fetchEmployees(query),
    // Keeps the old rows on screen while the next page loads, so the table does not jump
    placeholderData: keepPreviousData,
  })

  function openPage(newPage: number) {
    setParams((current) => {
      current.set('page', String(newPage))
      return current
    })
  }

  /** Sorts from the first page, and turns the order around when the column is already sorted. */
  function sortBy(column: string) {
    setParams((current) => {
      current.set('sort', column)
      current.set('direction', column === sort && direction === 'asc' ? 'desc' : 'asc')
      current.delete('page')
      return current
    })
  }

  /** Shows the first page of the new result. An empty value removes the filter. */
  function filterBy(name: FilterName, value: string) {
    setParams((current) => {
      setFilter(current, name, value)
      return current
    })
  }

  function clearFilters() {
    setParams((current) => {
      for (const name of filterNames) setFilter(current, name, '')
      return current
    })
  }

  return (
    <>
      <div className="mb-4 flex min-h-8 flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-semibold">Employees</h1>
          <Button asChild>
            <Link to="/employees/new">Add employee</Link>
          </Button>
        </div>
        {list.data && <Pager page={page} pageSize={pageSize} total={list.data.total} onOpen={openPage} />}
      </div>
      <EmployeeFilters params={params} onFilter={filterBy} onClear={clearFilters} />
      {list.isPending && <p role="status">Loading employees…</p>}
      {list.isError && <p role="alert">The employees could not be loaded. Refresh the page to try again.</p>}
      {list.data && (
        <EmployeeTable
          employees={list.data.employees}
          sort={sort}
          direction={direction}
          canSortBySalary={params.has('country')}
          onSort={sortBy}
          isStale={list.isPlaceholderData}
        />
      )}
      {list.data?.total === 0 && <p className="py-8 text-center">No employees match the search and filters.</p>}
    </>
  )
}

function setFilter(params: URLSearchParams, name: FilterName, value: string) {
  if (value) params.set(name, value)
  else params.delete(name)
  params.delete('page')

  // Salaries can only be compared within one country, because currencies differ
  if (!params.has('country') && params.get('sort') === 'salary') {
    params.delete('sort')
    params.delete('direction')
  }
}
