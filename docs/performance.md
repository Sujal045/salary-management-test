# Performance

Measured on 31 December 2026 with the sample data: 10,000 employees and 22,803 salary records. The
online database had one more employee and two more salary records by then, because someone had tried
the forms.

In short:

- **A typical request takes about 0.3 seconds** from the development computer. Almost all of that is
  distance, not our code.
- **The slowest query takes 44 ms** in the online database.
- **The first visit after a quiet period is slow: 27.5 seconds**, because the free hosting goes to
  sleep. This is the delay HR would notice most.

## The live site

Whole requests from the development computer to the live site in Oregon, with the network included.
Each ran 10 times, one after the other, after one run that was not counted.

| Request | Median | Slowest |
| --- | --- | --- |
| Health check, which does not use the database | 290 ms | 325 ms |
| First page, by name | 298 ms | 987 ms |
| Last page, by name | 290 ms | 341 ms |
| Search "sato" | 283 ms | 348 ms |
| One country, highest salary first | 307 ms | 383 ms |
| One employee with history | 257 ms | 362 ms |
| Pay by country | 276 ms | 355 ms |
| Pay by job title in one country | 278 ms | 360 ms |
| People far from the median | 307 ms | 387 ms |

The health check does no real work and takes as long as the rest. The differences between the rows
are too small to compare them: the network varies more than that.

**After a quiet period** the free hosting stops the server, and the next visitor waits for it to
start. We saw this once, after almost four hours without a deploy: the first page took 27.5 seconds
and the first list after it 1.8 seconds. A paid instance does not sleep.

**What the browser downloads:** the page is one script of 113 kB and one stylesheet of 7 kB,
compressed. A list of 25 employees is less than 1 kB.

## The queries

A list is one page of 25 employees with their current salary, plus the count of all matches.

### On Neon, the online database

Time spent inside the database, as reported by PostgreSQL 18 on Neon in Oregon
(`EXPLAIN ANALYZE`, 9 runs each). It leaves out the network.

| Query | Median | Slowest |
| --- | --- | --- |
| First page, by name | 23.1 ms | 26.2 ms |
| Last page, by name | 27.3 ms | 27.5 ms |
| Search "sato" | 18.5 ms | 20.4 ms |
| One country, highest salary first | 14.2 ms | 18.7 ms |
| Country, department and job title | 13.6 ms | 16.4 ms |
| One employee with history | 0.1 ms | 0.1 ms |
| Pay by country | 23.1 ms | 37.2 ms |
| Pay by job title in one country | 14.8 ms | 21.0 ms |
| People far from the median | 44.3 ms | 49.6 ms |

The insights are fast enough to calculate on each visit, so they are never stored. That way they cannot be out of date.

The server and the database are both in Oregon, because a list makes two trips to the database. From
the development computer, one empty query took 411 ms and a full list about 800 ms.

### On the development computer

PostgreSQL 18 with no network in between, timed from the server code. Each query ran 30 times, after
one run that was not counted. We used the first six rows to compare indexes. The insights were
measured later, in the same way and on the same data.

| Query | Median | Slowest |
| --- | --- | --- |
| First page, by name | 20.8 ms | 22.4 ms |
| Last page, by name | 33.2 ms | 34.5 ms |
| Search "sato" | 28.4 ms | 33.8 ms |
| One country, highest salary first | 11.3 ms | 13.6 ms |
| Country, department and job title | 11.0 ms | 13.8 ms |
| One employee with history | 0.9 ms | 1.2 ms |
| Pay by country | 31.7 ms | 35.3 ms |
| Pay by job title in one country | 15.0 ms | 24.8 ms |
| People far from the median | 38.6 ms | 49.1 ms |

## Which indexes we tried

| Index | Effect on the median | Decision |
| --- | --- | --- |
| Employee and date (comes with the "one salary per date" rule) | One employee: 3.0 ms without it, 0.9 ms with it. No clear change for lists | Keep. The rule needs it anyway |
| Country, name and job title | At most 1 ms on any list | Not added |
| Text search on name and email | Search: 28.4 ms to 12.4 ms. Other lists did not get faster | Not added. It needs an extra PostgreSQL extension to save 16 ms |

On the live site, a search takes as long as an empty request, so 16 ms less would not be noticed. We
would try this index again with many more employees.

## What we did not measure

- Many people at the same time. The app is made for one HR Manager.
- Saving. Trying it on the live site would change the demo data.
- How long the browser needs to draw a page.

## How to repeat this

Put the address of a PostgreSQL database in `server/.env` (see `server/.env.example`), then run:

```bash
npm run seed -w server
npm run measure -w server
npm run measure:live -w server -- https://salary-management-test.onrender.com
```

`measure` times the queries, and its results include the network to the database. Its first line shows
an empty query for comparison. `measure:live` times whole requests to a running site. Both only read.
The `EXPLAIN ANALYZE` figures came from a one-time script that ran the same queries.

`seed` refuses a database that already has employees. `npm run seed -w server -- --replace` deletes
everything in it first.
