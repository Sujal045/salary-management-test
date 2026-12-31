import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import express from 'express'
import request from 'supertest'
import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { createApp } from './app.ts'
import { handleErrors } from './routes/errors.ts'

let webRoot: string

beforeAll(() => {
  webRoot = mkdtempSync(join(tmpdir(), 'web-'))
  writeFileSync(join(webRoot, 'index.html'), '<title>Built page</title>')
})

afterAll(() => {
  rmSync(webRoot, { recursive: true })
})

test('the health check says the service is up', async () => {
  const response = await request(createApp(webRoot)).get('/api/health')

  expect(response.status).toBe(200)
  expect(response.body).toEqual({ status: 'ok' })
})

test('the home address shows the built web page', async () => {
  const response = await request(createApp(webRoot)).get('/')

  expect(response.status).toBe(200)
  expect(response.text).toContain('Built page')
})

test('an unknown API address answers with an error in the shared format', async () => {
  const response = await request(createApp(webRoot)).get('/api/nothing-here')

  expect(response.status).toBe(404)
  expect(response.body).toEqual({ error: { code: 'not_found', message: 'There is nothing at this address' } })
})

test('an unexpected failure is logged, and its details are not sent to the browser', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const app = express()
  app.get('/broken', () => {
    throw new Error('password=secret')
  })
  app.use(handleErrors)

  const response = await request(app).get('/broken')

  expect(response.status).toBe(500)
  expect(response.body).toEqual({
    error: { code: 'internal_error', message: 'Something went wrong. Please try again.' },
  })
  expect(log).toHaveBeenCalledWith(new Error('password=secret'))
  log.mockRestore()
})
