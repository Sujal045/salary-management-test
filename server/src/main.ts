import { join } from 'node:path'
import { createApp } from './app.ts'

const port = Number(process.env.PORT ?? 3000)
const webRoot = join(import.meta.dirname, '../../web/dist')

createApp(webRoot).listen(port, (error) => {
  if (error) throw error
  console.log(`Listening on port ${port}`)
})
