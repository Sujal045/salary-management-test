/** Runs a task many times, one after the other, and prints how long it took. */
export async function measure(name: string, runs: number, task: () => Promise<unknown>) {
  await task() // not counted, because the first run also opens the connection
  const times = []
  for (let run = 0; run < runs; run++) {
    const start = performance.now()
    await task()
    times.push(performance.now() - start)
  }
  times.sort((a, b) => a - b)
  console.log(`${name}: median ${times[Math.floor(runs / 2)]!.toFixed(1)} ms, slowest ${times.at(-1)!.toFixed(1)} ms`)
}
