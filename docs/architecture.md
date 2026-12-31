# Architecture

This is the plan before any code is written. It is updated when the code teaches us something.
The reasons behind the choices are in [trade-offs.md](trade-offs.md).

## Overview

One repository, one deployed service, one database.

```mermaid
flowchart LR
  HR[HR Manager's browser]
  subgraph Render[One Render service]
    Static[Built React app]
    Routes[Routes: HTTP and input checks]
    Services[Services: business rules]
    Repos[Repositories: SQL]
    Routes --> Services --> Repos
  end
  DB[(PostgreSQL on Neon)]
  HR -->|loads the page| Static
  HR -->|/api| Routes
  Repos --> DB
```

| Layer | Does | Must not do |
| --- | --- | --- |
| Route | Read the request, check its shape with Zod, choose the HTTP status | Contain business rules or SQL |
| Service | Apply the rules, decide what to load and save | Know about Express |
| Repository | Run SQL and return plain objects. Each save is one transaction | Decide what is allowed |
| Domain functions | Money, currency conversion, salary change rules | Touch the database, the clock or the network |

When there are no rules to apply, as for the employee list, the route calls the repository directly.

`server` holds the API, the schema and the seed script. `web` holds the React app, and imports
the API's TypeScript types from `server` as types only, so the two cannot drift apart.

The page, sorting, search and filters of the employee table live in the web address, so refresh,
bookmarks and the back button work. The parts in `web/src/components/ui` are copied in by shadcn/ui,
not written by us.

## Data model

```mermaid
erDiagram
  currencies ||--o{ countries : "used by"
  countries ||--o{ employees : "employs"
  departments ||--o{ employees : "groups"
  job_titles ||--o{ employees : "describes"
  employees ||--|{ salary_records : "is paid"
  currencies ||--o{ salary_records : "is in"

  currencies {
    text code PK "USD, JPY"
    int minor_digits "2 for USD, 0 for JPY"
    bigint usd_micros_per_unit "fixed rate, as an integer"
    date rate_as_of
  }
  countries {
    text code PK
    text name
    text currency_code FK
  }
  departments {
    int id PK
    text name UK
  }
  job_titles {
    int id PK
    text name UK
  }
  employees {
    int id PK
    text full_name
    text email UK
    text country_code FK "fixed after creation"
    int department_id FK
    int job_title_id FK
    int version "goes up on every change"
  }
  salary_records {
    int id PK
    int employee_id FK
    bigint amount_minor "greater than 0"
    text currency_code FK
    date effective_date
    text reason
    timestamp created_at
  }
```

- **Current salary** is not stored. It is the record with the latest `effective_date` on or
  before today. An employee never has two records on the same date.
- **Salary records are only ever added.** The application has no update or delete for them.
- **The database refuses bad data by itself:** a repeated email in any letter case, an unknown
  country, department, job title, employee or currency, a salary of zero or less, and a second
  salary on the same date.
- **Every employee starts with one salary record**, created in the same transaction.
- **Index:** the unique constraint on `salary_records (employee_id, effective_date)` also makes
  loading one employee faster. We measured others and did not need them: see
  [performance.md](performance.md).

The tables are defined in `server/src/db/schema.ts`. After changing them, run
`npm run db:generate -w server` to write a new SQL migration, and commit it. Tests build their
database from the same migrations that production uses.

## How a salary change flows

```mermaid
sequenceDiagram
  actor HR as HR Manager
  participant R as Route
  participant S as Service
  participant D as Database
  HR->>R: POST salary change for employee 42
  R->>R: Check the shape of the input
  R->>S: changeSalary(input)
  S->>D: Load the employee and salary history
  S->>S: Check the amount, date and reason
  S->>D: Save, only if the version still matches
  alt Saved
    S-->>R: The employee, and any raises planned for later
    R-->>HR: 201 with both
  else Changed since it was opened
    S-->>R: Refused
    R-->>HR: 409
  end
```

The request carries the amount, date, reason and the version the HR Manager opened. An unknown
employee gets a 404, and a failed check a 400, before anything is saved. Saving raises the version
and adds the record in one transaction. Editing an employee uses the same version check.

A new salary must start after the one in effect today and at most 12 months ahead. For someone who
has not started yet, it must start after their first salary. Raises already planned for later do not
block it. The response lists them, and the page warns HR before saving and marks planned raises in
the history. The page treats every salary after the current one as planned, so the clock of HR's
computer does not matter.

The first salary of a new employee can start on any date from 1900 up to 12 months ahead, and its
reason is always "Hired". A repeated email is caught by the database when saving, not looked up
first, so two people saving the same email at once cannot both succeed.

## How an insight is calculated

1. SQL finds each employee's current salary for the given date and groups it by country. It
   returns a few rows in local currency, not 10,000.
2. A domain function converts each country total to USD, rounds it once, and adds them up. The
   organization total therefore always equals the sum of the country figures on screen.

The median and average can fall between two minor units. They are rounded to a whole minor unit
in SQL, so only integers leave the database.

The insights page only shows these figures; it calculates nothing. The list of people far from the
median comes with the limits that were used, so the explanation on the page always matches the rule.
The country chosen for pay by job title is in the page address, so it survives a refresh.

## When something is loading, empty or wrong

Every page uses the same component while something loads or has failed. After a failure it offers
"Try again", because the connection may be back. When the API refused, trying again would not help,
so it says why and links to all employees. An empty result always says so in words.

## Rules that apply everywhere

- **Today's date** is one UTC date. It is read in one place at the edge of the server and passed
  down as an argument, so tests choose the date.
- **Errors** share one shape: `{ error: { code, message, fields? } }`. `fields` lets the form
  show a message beside each input. Statuses: 400 invalid input, 404 not found, 409 conflict.
- **Secrets** come from environment variables only. `.env.example` lists the names, not values.

## Deployment

One Render Web Service, created by hand in the Render dashboard with these settings:

| Setting | Value |
| --- | --- |
| Region | Oregon. The database will be created in the same region |
| Plan | Free |
| Build command | `npm ci && npm run build` |
| Start command | `npm start` |
| Health check path | `/api/health` |
| Auto-deploy | After CI checks pass, so a failing commit never reaches the live site |

## Tests

| Level | Covers | Runs on |
| --- | --- | --- |
| Domain | Money, conversion, salary change rules | Plain functions |
| API and SQL | Filters, current salary, insights, errors | Supertest with PGlite, using the real migrations |
| Web | Forms, tables, and loading, empty and error states | React Testing Library |
| One journey | Find an employee, change the salary, see the history. Also one bug that only shows in a real browser | Playwright, separate from the fast suite |

The journey runs with `npm run e2e` and needs Google Chrome, but no database: `journey-server.ts`
starts the real app with a PostgreSQL inside its own process, 200 sample employees and a fixed date.
