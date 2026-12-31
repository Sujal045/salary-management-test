/** Shown in place of a part of the page that is still loading, or that failed to load. */
export function NotLoaded({ error }: { error: Error | null }) {
  if (error) return <p role="alert">These figures could not be loaded.</p>
  return <p role="status">Loading figures…</p>
}
