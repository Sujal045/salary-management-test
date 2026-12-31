# Performance

Measured with 10,000 employees and 22,803 salary records, on 31 December 2026.

## How the queries perform

A list is one page of 25 employees with their current salary, plus the count of all matches.

### On Neon, the online database

Time spent inside the database, as reported by PostgreSQL 18 on Neon's free plan in Oregon
(`EXPLAIN ANALYZE`, 9 runs each). It leaves out the network.

| Query | Median | Slowest |
| --- | --- | --- |
| First page, by name | 17.5 ms | 17.9 ms |
| Last page, by name | 19.9 ms | 29.3 ms |
| Search "sato" | 16.6 ms | 17.0 ms |
| One country, highest salary first | 11.4 ms | 17.5 ms |
| Country, department and job title | 11.1 ms | 11.9 ms |
| One employee with history | 0.3 ms | 0.3 ms |

The network matters far more than the queries when the two are far apart. From the development
computer, one empty query took 411 ms and a full list about 800 ms. That is why the server and the
database are both in Oregon. The live site itself is not measured yet.

### On the development computer

PostgreSQL 18 with no network in between, timed from the server code. Each query ran 30 times, after
one run that was not counted. We used these numbers to compare indexes.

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

`measure` times whole queries, so its results include the network. Its first line shows an empty query
for comparison.

`seed` refuses a database that already has employees. `npm run seed -w server -- --replace` deletes
everything in it first. `measure` only reads.
