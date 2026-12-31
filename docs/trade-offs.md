# Trade-offs

Each entry gives the decision, what else was possible, why, and what would change our mind.

The limits that matter most:

1. **There is no login.** Anyone with the URL can change data, so it must hold only made-up data.
2. **A planned raise cannot be corrected or cancelled.**
3. **People who leave still count in the figures.**
4. **The first visit after a quiet period is slow.** We measured 27.5 seconds once.

## Product

| Decision | Alternatives | Why | We would change it when |
| --- | --- | --- | --- |
| No login | Shared password; full accounts | One persona, and only made-up data. The cost: anyone with the URL can change data | Any real salary goes in. This comes first, before any other feature |
| Fixed exchange rates with a date | Live rates | Totals change only when pay changes, and tests are repeatable. The cost: USD figures age | Finance needs figures at a specific month's rate |
| Outlier = more than 40% from the median of the same job title and country, with 5 or more people | Interquartile range; standard deviation; official pay bands | HR can explain it in one sentence, and the median is not pulled by the outlier itself. The cost: 40% is a starting guess, not an ACME policy | ACME has pay bands, or the list is too long or too short to be useful |
| Correct a mistake by adding a record | Edit or delete the wrong one | The history stays complete. The cost: mistakes stay visible, and the correction must start at least one day after the wrong salary | HR needs to hide or mark mistakes |
| Compare a new salary date with the salary in effect today | Our old rule: compare it with the latest record | Under the old rule, a raise planned for June blocked a change in April, and a mistyped year such as 2206 blocked every normal raise after it. Now dates can be at most 12 months ahead, each date has one salary, and HR is warned about a later planned raise before saving, but not blocked. **Known limit:** a planned raise cannot be corrected or cancelled yet | HR needs to correct or cancel a planned raise |
| Sort by salary only when one country is selected | Sort everyone by raw amount; sort by USD value | 5,000,000 yen is not more than 90,000 dollars, so a raw sort would mislead | HR asks for one worldwide ranking. Then sort by USD value |
| Search and sorting treat accented letters as different letters | PostgreSQL's `unaccent` extension and a language-aware sort order | Simpler, and enough for a demo. The cost: searching "Jose" does not find "José", and "Élodie" comes after "Zoe" | HR cannot find people by typing plain letters |
| One date for everyone, in UTC | Today's date in each employee's country | One rule for every figure, and tests can choose the date. The cost: a raise starts at midnight UTC, which is 9 in the morning in Japan and still the evening before in the United States | The exact hour matters, for example when payroll reads the data |
| Tables on the insights page | Charts | HR needs the exact figures, and it avoids another library. The cost: differences are harder to see at a glance | HR wants to present the figures or compare many countries |
| Only salaries keep a history | A log of every change, with who made it | There is one user and no login, so there is no name to record. The cost: a changed name, email, department or job title replaces the old one | A second person gets access |
| Leavers are not handled | A leaving date on the employee | Not in the brief. The cost: they still count in the figures | First real use. It is the most likely next feature |

## Technical

| Decision | Alternatives | Why | We would change it when |
| --- | --- | --- | --- |
| PostgreSQL on Neon | SQLite file | It has median functions built in. A SQLite file would be lost, because Render's free service does not keep its disk | It runs on a server with a permanent disk and one user, where SQLite is simpler |
| PGlite for tests | Docker PostgreSQL; mocks | Real PostgreSQL inside the test process, with no setup. The cost: it has one connection, so it cannot show two transactions truly racing | We rely on row locks. Then add a small suite on a full PostgreSQL |
| Version number to catch two edits at once | Last save wins; locking the row while someone edits | Nothing is lost silently, and nobody is blocked by an open tab. The check is one `UPDATE ... WHERE version = ?`, which PostgreSQL makes safe. The cost: the second person must load the latest details and type their change again | Conflicts are frequent enough to need merging |
| Integers in minor units | `numeric` column; decimal library | Exact, and simple in both SQL and TypeScript | We need fractions of a minor unit |
| Work out the current salary when asked | Store it on the employee as well | One source of truth, and a future raise starts counting on its date with no nightly job. The cost: a more complex query, though the slowest list takes 27 ms in the online database | Measurements show it is too slow |
| Insight rules live in SQL only | Load rows into Node; write each rule in both places | A rule written twice can disagree with itself. The cost: these rules need a database to test, which PGlite makes cheap. Two exceptions in TypeScript: the salary change check finds one employee's current record, and a test makes sure it agrees with the SQL. Country totals are converted to USD by the same tested function every time | A rule becomes too complex to read in SQL |
| Page by page number (`OFFSET`) | Cursor paging | HR can jump to a page and see a total. Sorting always ends with the id, so ties keep a stable order. The last page takes 27 ms in the online database, the first 23 ms | The table grows far beyond 10,000 rows |
| No index for text search | PostgreSQL's `pg_trgm` extension | It would save about 16 ms, and a request takes about 300 ms. See [performance.md](performance.md) | There are many more employees |
| One service for API and web | Two deployments | One URL, no cross-origin setup, one thing to deploy | The two need to scale or release separately |
| Input is checked on the server only | Repeat the checks in the browser; share the Zod rules with it | Each rule exists once, so the form and the API cannot disagree. The cost: HR sees an error only after pressing save | Waiting for the answer annoys HR |
| Page, sorting and filters live in the web address | Keep them inside the page | Refresh, bookmarks and the back button work. The cost: someone can open a damaged address, so the page must explain that | There are too many filters to fit in an address |
| No form library | React Hook Form | The forms are small. The browser holds what is typed, and we read it once on save. The cost: extras are ours to build. For example, nothing warns HR about leaving a half-filled form | A form gets steps, or fields that depend on each other |
| shadcn/ui, copied into our code | A packaged library such as MUI | We can read and change every part. The cost: updates do not arrive by themselves | We change so much that we are building our own library |
| One browser journey and one test for a browser-only bug, in Chrome | A journey for every feature, in every browser | The faster tests cover the details. The cost: Firefox and Safari are not tested | More bugs appear that only a real browser shows, or people use another browser |
| Drizzle ORM | Raw SQL; Prisma | Typed queries that stay close to SQL, and it runs on both Neon and PGlite | Most queries end up as raw SQL anyway |
| Our own small generator for the sample data | Faker library | The same data every time, even after packages are updated, and pay that fits the job title and country. The cost: short name lists, so names repeat, and pay levels are invented, not survey data | We need more variety than the lists give |
| Free hosting | Paid instance | Enough for a demo. The cost: the service and the database sleep when idle, so the first visit is slow: we saw 27.5 seconds | Real users depend on it |
