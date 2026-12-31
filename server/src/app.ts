import express from 'express'
import { answerNotFound, handleErrors } from './routes/errors.ts'

/** @param webRoot folder that holds the built web page */
export function createApp(webRoot: string) {
  const app = express()

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' })
  })

  app.use('/api', answerNotFound)
  app.use(express.static(webRoot))
  app.use(handleErrors)

  return app
}
