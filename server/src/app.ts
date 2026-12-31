import { join } from 'node:path'
import express from 'express'
import { listChoices } from './db/choices.ts'
import type { Database } from './db/database.ts'
import { employeeRoutes } from './routes/employees.ts'
import { answerNotFound, handleErrors } from './routes/errors.ts'
import { insightRoutes } from './routes/insights.ts'

type Options = {
  db: Database
  /** The date as YYYY-MM-DD. The clock is read only here, so tests can choose the date. */
  today: () => string
  /** Folder that holds the built web page. */
  webRoot: string
}

export function createApp({ db, today, webRoot }: Options) {
  const app = express()
  app.use(express.json())

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' })
  })

  app.get('/api/choices', async (_request, response) => {
    response.json(await listChoices(db))
  })

  app.use('/api/employees', employeeRoutes(db, today))
  app.use('/api/insights', insightRoutes(db, today))
  app.use('/api', answerNotFound)
  app.use(express.static(webRoot))
  // The page itself decides what to show at addresses such as /employees/42
  app.get('/{*address}', (_request, response) => {
    response.sendFile(join(webRoot, 'index.html'))
  })
  app.use(handleErrors)

  return app
}
