import type { ErrorRequestHandler, RequestHandler } from 'express'
import { ZodError } from 'zod'

/** Every error the API sends has this shape. */
export type ApiError = {
  error: {
    code: 'invalid_input' | 'not_found' | 'internal_error'
    message: string
    /** One message for each wrong field, so a form can show it beside the input. */
    fields?: Record<string, string>
  }
}

export const answerNotFound: RequestHandler = (_request, response) => {
  const body: ApiError = { error: { code: 'not_found', message: 'There is nothing at this address' } }
  response.status(404).json(body)
}

/** Express recognizes an error handler by its four parameters, so all of them must stay. */
export const handleErrors: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof ZodError) {
    const fields = Object.fromEntries(error.issues.map((issue) => [issue.path.join('.'), issue.message]))
    const body: ApiError = { error: { code: 'invalid_input', message: 'Some values are not valid', fields } }
    response.status(400).json(body)
    return
  }

  console.error(error)
  const body: ApiError = { error: { code: 'internal_error', message: 'Something went wrong. Please try again.' } }
  response.status(500).json(body)
}
