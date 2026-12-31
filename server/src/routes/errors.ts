import type { ErrorRequestHandler, RequestHandler } from 'express'
import { ZodError } from 'zod'
import { Conflict, InvalidInput, NotFound } from '../services/errors.ts'

/** Every error the API sends has this shape. */
export type ApiError = {
  error: {
    code: 'invalid_input' | 'not_found' | 'conflict' | 'internal_error'
    message: string
    /** One message for each wrong field, so a form can show it beside the input. */
    fields?: Record<string, string>
  }
}

export const answerNotFound: RequestHandler = () => {
  throw new NotFound('There is nothing at this address')
}

/** Express recognizes an error handler by its four parameters, so all of them must stay. */
export const handleErrors: ErrorRequestHandler = (error, _request, response, _next) => {
  const [status, body] = describe(error)
  response.status(status).json({ error: body } satisfies ApiError)
}

function describe(error: unknown): [status: number, body: ApiError['error']] {
  if (error instanceof ZodError) {
    const fields = Object.fromEntries(error.issues.map((issue) => [issue.path.join('.'), issue.message]))
    return [400, { code: 'invalid_input', message: 'Some values are not valid', fields }]
  }
  if (error instanceof InvalidInput) return [400, { code: 'invalid_input', message: error.message, fields: error.fields }]
  if (error instanceof NotFound) return [404, { code: 'not_found', message: error.message }]
  if (error instanceof Conflict) return [409, { code: 'conflict', message: error.message }]

  // Express itself refuses broken JSON and broken addresses, and marks them with a 4xx status
  if (error instanceof Error && 'status' in error && Number(error.status) < 500) {
    return [400, { code: 'invalid_input', message: 'The request could not be read' }]
  }

  console.error(error)
  return [500, { code: 'internal_error', message: 'Something went wrong. Please try again.' }]
}
