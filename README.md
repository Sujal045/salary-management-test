# Employee Salary Management

A web app for the HR Manager of ACME, an organization with 10,000 employees in eight countries. It
replaces salary spreadsheets and answers questions about how the organization pays people.

- **Live app:** https://salary-management-test.onrender.com. The first visit can take about half a
  minute, because the free hosting sleeps when nobody uses it.
- **Demo video:** to be added.

All employees are made up. There is no login, so anyone with the link can change the data.

## What it does

- **Find employees** by name or email, and filter by country, department and job title.
- **Add and edit employees.** If someone else saved first, nothing is overwritten.
- **Change a salary** from a chosen date. Every change is kept in the history, and HR is warned
  before saving when a later raise is already planned.
- **Answer pay questions:** pay by country, pay by job title in a country, and who is paid far above
  or below the median.

## Documents

| Document | What it answers |
| --- | --- |
| [Requirements](docs/requirements.md) | What we built, what we left out, and why |
| [Architecture](docs/architecture.md) | How the parts fit together, with diagrams |
| [Trade-offs](docs/trade-offs.md) | Which choices we made, and what would change our mind |
| [Performance](docs/performance.md) | What we measured with 10,000 employees |
| [AI workflow](docs/ai-workflow.md) | Where AI was corrected, with the [starting prompt](docs/ai/kickoff-prompt.md) and the [working rules](CLAUDE.md) |

## Run it

You need Node.js 24 or newer.

```bash
npm ci
npm run build
```

### Quick look, without a database

This starts the app with 200 employees in memory. Changes are lost when it stops.

```bash
node server/src/journey-server.ts
```

Open http://localhost:4320. This copy always believes that today is 15 January 2026.

### With 10,000 employees

You need an empty PostgreSQL database. We use version 18.

1. Copy `server/.env.example` to `server/.env`, and fill in the address of the database.
2. Create the tables and the employees:

   ```bash
   npm run seed -w server
   ```

3. Start the app, and open http://localhost:3000:

   ```bash
   npm start
   ```

The seed creates the same employees every time. It refuses a database that already has employees. To
delete everything and start again, run `npm run seed -w server -- --replace`.

### While developing

Run these in two terminals, and open http://localhost:5173. Both restart or refresh when a file changes.

```bash
npm run dev -w server
```

```bash
npm run dev -w web
```

## Test it

| Command | What it checks |
| --- | --- |
| `npm test` | Rules, SQL, API and pages. No database or network needed |
| `npm run e2e` | The main journey in a real browser. Needs Google Chrome |
| `npm run typecheck` | Types |
| `npm run lint` | Code style and common mistakes |

GitHub runs all four on every push, and only a passing commit goes live.

## Where things are

| Folder | Content |
| --- | --- |
| `server/src/domain` | Rules for money, currencies and salary changes, as plain functions |
| `server/src/db` | Tables and SQL |
| `server/src/services`, `server/src/routes` | What the app allows, and the HTTP API |
| `server/src/seed` | The generator for the sample employees |
| `web/src` | The React pages |
| `e2e` | The browser tests |

Built with TypeScript, React, Express, PostgreSQL and Drizzle.
