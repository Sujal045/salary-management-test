import type { ErrorRequestHandler, RequestHandler } from 'express'

/** Every error the API sends has this shape. */
export type ApiError = {
  error: {
    code: 'not_found' | 'internal_error'
    message: string
  }
}

export const answerNotFound: RequestHandler = (_request, response) => {
  const body: ApiError = { error: { code: 'not_found', message: 'There is nothing at this address' } }
  response.status(404).json(body)
}

/** Express recognizes an error handler by its four parameters, so all of them must stay. */
export const handleErrors: ErrorRequestHandler = (error, _request, response, _next) => {
  console.error(error)
  const body: ApiError = { error: { code: 'internal_error', message: 'Something went wrong. Please try again.' } }
  response.status(500).json(body)
}
