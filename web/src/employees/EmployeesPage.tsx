import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { fetchEmployees } from '../api.ts'
import { EmployeeTable } from './EmployeeTable.tsx'
import { Pager } from './Pager.tsx'

const pageSize = 25

/** The page and sorting live in the address, so refresh, bookmarks and the back button work. */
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

  return (
    <>
      <div className="mb-4 flex min-h-8 flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Employees</h1>
        {list.data && <Pager page={page} pageSize={pageSize} total={list.data.total} onOpen={openPage} />}
      </div>
      {list.isPending && <p role="status">Loading employees…</p>}
      {list.isError && <p role="alert">The employees could not be loaded. Refresh the page to try again.</p>}
      {list.data && (
        <EmployeeTable
          employees={list.data.employees}
          sort={sort}
          direction={direction}
          onSort={sortBy}
          isStale={list.isPlaceholderData}
        />
      )}
    </>
  )
}
