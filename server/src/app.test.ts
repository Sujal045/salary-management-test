import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { createApp } from './app.ts'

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
