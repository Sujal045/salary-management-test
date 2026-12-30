import express from 'express'

/** @param webRoot folder that holds the built web page */
export function createApp(webRoot: string) {
  const app = express()

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' })
  })

  app.use(express.static(webRoot))

  return app
}
