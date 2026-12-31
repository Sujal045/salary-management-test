import { Button } from '@/components/ui/button'
import { Refusal } from '../api.ts'

type Props = {
  error: Error | null
  /** Offered when someone else saved first. */
  onLoadLatest?: () => void
}

export function SaveError({ error, onLoadLatest }: Props) {
  if (!error) return null

  return (
    <>
      <p role="alert" className="text-sm text-destructive">
        {error instanceof Refusal ? error.message : 'The employee could not be saved. Please try again.'}
      </p>
      {error instanceof Refusal && error.code === 'conflict' && (
        <Button type="button" variant="outline" onClick={onLoadLatest}>
          Load the latest details
        </Button>
      )}
    </>
  )
}
