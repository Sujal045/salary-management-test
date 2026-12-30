import { namesFor } from './names.ts'
import { createRandom } from './random.ts'
import { countries, jobTitles } from './reference-data.ts'

type Options = {
  count: number
  /** The same seed always gives the same employees. */
  seed: number
  today: string
}

export function generateEmployees({ count, seed }: Options) {
  const random = createRandom(seed)

  return Array.from({ length: count }, (_, index) => {
    const country = random.pickWeighted(countries)
    const jobTitle = random.pickWeighted(jobTitles)
    const { firstNames, lastNames } = namesFor(country.code)
    const firstName = random.pick(firstNames)
    const lastName = random.pick(lastNames)

    return {
      fullName: `${firstName} ${lastName}`,
      // The number keeps emails different. The .example ending is reserved, so no mail can reach anyone.
      email: `${plain(firstName)}.${plain(lastName)}.${index + 1}@acme.example`,
      countryCode: country.code,
      department: jobTitle.department,
      jobTitle: jobTitle.name,
    }
  })
}

/** Turns "Jürgen" into "jurgen". */
function plain(name: string) {
  return name.normalize('NFD').replace(/\p{Mark}/gu, '').toLowerCase()
}
