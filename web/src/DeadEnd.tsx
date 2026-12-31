import { Link } from 'react-router'

/** For an address that leads nowhere. */
export function DeadEnd({ message }: { message: string }) {
  return (
    <div className="grid gap-2">
      <p role="alert">{message}</p>
      <Link to="/" className="text-sm font-medium text-primary hover:underline">
        Show all employees
      </Link>
    </div>
  )
}
