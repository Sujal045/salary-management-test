import { Router } from 'express'
import { z } from 'zod'
import type { Database } from '../db/database.ts'
import { findOutliers, payPerJobTitle } from '../db/insights.ts'
import { payByCountry } from '../services/insights.ts'

const jobTitleQuery = z.object({ country: z.string('Choose a country').min(1, 'Choose a country') })

export function insightRoutes(db: Database, today: () => string) {
  const routes = Router()

  routes.get('/countries', async (_request, response) => {
    response.json(await payByCountry(db, today()))
  })

  routes.get('/job-titles', async (request, response) => {
    const { country } = jobTitleQuery.parse(request.query)

    response.json({ jobTitles: await payPerJobTitle(db, country, today()) })
  })

  routes.get('/outliers', async (_request, response) => {
    response.json({ employees: await findOutliers(db, today()) })
  })

  return routes
}
