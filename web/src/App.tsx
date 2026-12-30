import { useQuery } from '@tanstack/react-query'

async function checkHealth() {
  const response = await fetch('/api/health')
  if (!response.ok) throw new Error(`Health check answered ${response.status}`)
  return true
}

export function App() {
  const health = useQuery({ queryKey: ['health'], queryFn: checkHealth })

  return (
    <main>
      <h1>ACME Salary Management</h1>
      {health.isPending && <p>Checking the service…</p>}
      {health.isSuccess && <p>Service is up</p>}
      {health.isError && <p>Service is not responding</p>}
    </main>
  )
}
