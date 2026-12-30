import request from 'supertest'
import { expect, test } from 'vitest'
import { createApp } from './app.ts'

test('the health check says the service is up', async () => {
  const response = await request(createApp()).get('/api/health')

  expect(response.status).toBe(200)
  expect(response.body).toEqual({ status: 'ok' })
})
