# Performance

Measured with 10,000 employees and 22,803 salary records, on 31 December 2026.

**These are local numbers:** PostgreSQL 18 on the development computer, with no network in between.
They compare options with each other. They do not say how fast the live site is; that will be
measured on Neon.

## How the queries perform

Each query ran 30 times, after one run that was not counted. A list is one page of 25 employees with
their current salary, plus the count of all matches.

| Query | Median | Slowest |
| --- | --- | --- |
| First page, by name | 20.8 ms | 22.4 ms |
| Last page, by name | 33.2 ms | 34.5 ms |
| Search "sato" | 28.4 ms | 33.8 ms |
| One country, highest salary first | 11.3 ms | 13.6 ms |
| Country, department and job title | 11.0 ms | 13.8 ms |
| One employee with history | 0.9 ms | 1.2 ms |

## Which indexes we tried

| Index | Effect on the median | Decision |
| --- | --- | --- |
| Employee and date (comes with the "one salary per date" rule) | One employee: 3.0 ms without it, 0.9 ms with it. No clear change for lists | Keep. The rule needs it anyway |
| Country, name and job title | At most 1 ms on any list | Not added |
| Text search on name and email | Search: 28.4 ms to 12.4 ms. Other lists did not get faster | Not added. It needs an extra PostgreSQL extension to save 16 ms |

We would try the text search index again with many more employees, or if search feels slow on the
live site.

## How to repeat this

Put the address of a PostgreSQL database in `server/.env` (see `server/.env.example`), then run:

```bash
npm run seed -w server
npm run measure -w server
```

`seed` refuses a database that already has employees. `npm run seed -w server -- --replace` deletes
everything in it first. `measure` only reads.
