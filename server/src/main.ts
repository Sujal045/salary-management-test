import { join } from 'node:path'
import { createApp } from './app.ts'
import { connectToDatabase } from './db/connect.ts'

const port = Number(process.env.PORT ?? 3000)
const app = createApp({
  db: connectToDatabase().db,
  // One date for everyone, in UTC
  today: () => new Date().toISOString().slice(0, 10),
  webRoot: join(import.meta.dirname, '../../web/dist'),
})

app.listen(port, (error) => {
  if (error) throw error
  console.log(`Listening on port ${port}`)
})
