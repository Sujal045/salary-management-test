import { Button } from '@/components/ui/button'

type Props = {
  page: number
  pageSize: number
  total: number
  onOpen: (page: number) => void
}

export function Pager({ page, pageSize, total, onOpen }: Props) {
  const lastPage = Math.max(1, Math.ceil(total / pageSize))
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-2 text-sm whitespace-nowrap text-muted-foreground tabular-nums">
        {`${from.toLocaleString('en-US')}–${to.toLocaleString('en-US')} of ${total.toLocaleString('en-US')}`}
      </span>
      <Button variant="outline" disabled={page <= 1} onClick={() => onOpen(1)}>
        First
      </Button>
      <Button variant="outline" disabled={page <= 1} onClick={() => onOpen(page - 1)}>
        Previous
      </Button>
      <Button variant="outline" disabled={page >= lastPage} onClick={() => onOpen(page + 1)}>
        Next
      </Button>
      <Button variant="outline" disabled={page >= lastPage} onClick={() => onOpen(lastPage)}>
        Last
      </Button>
    </div>
  )
}
