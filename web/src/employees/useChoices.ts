import { useQuery } from '@tanstack/react-query'
import { fetchChoices } from '../api.ts'

/** Countries, departments and job titles. Loaded once, because they never change while the app is open. */
export function useChoices() {
  return useQuery({ queryKey: ['choices'], queryFn: fetchChoices, staleTime: Infinity })
}
