import type { UseQueryResult } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Refusal } from './api.ts'
import { DeadEnd } from './DeadEnd.tsx'

type Props = {
  /** Such as "employees". */
  what: string
  /** Everything that is needed before it can be shown. */
  queries: Pick<UseQueryResult, 'error' | 'refetch'>[]
}

/** Shown in place of something that is still loading, or that failed to load. */
export function NotLoaded({ what, queries }: Props) {
  const failed = queries.filter((query) => query.error)
  const error = failed[0]?.error

  if (!error) return <p role="status">{`Loading ${what}…`}</p>

  // Trying again does not help when the API refused. While loading, only the address can be invalid
  if (error instanceof Refusal && error.code !== 'internal_error') {
    return <DeadEnd message={error.code === 'invalid_input' ? 'This address is not valid.' : error.message} />
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <p role="alert">{`The ${what} could not be loaded.`}</p>
      <Button variant="outline" onClick={() => failed.forEach((query) => void query.refetch())}>
        Try again
      </Button>
    </div>
  )
}
