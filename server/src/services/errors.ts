/** Problems the user can act on. They know nothing about HTTP: routes/errors.ts chooses the status. */
export class NotFound extends Error {}

/** The data changed since the user opened it. */
export class Conflict extends Error {}

export class InvalidInput extends Error {
  /** One message for each wrong field. */
  readonly fields: Record<string, string>

  constructor(fields: Record<string, string>) {
    super('Some values are not valid')
    this.fields = fields
  }
}
