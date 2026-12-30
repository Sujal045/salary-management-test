# Working rules

Standing rules for AI work in this repository. The product scope is in
[docs/requirements.md](docs/requirements.md). The full starting prompt, with the stack
and phase plan, is in [docs/ai/kickoff-prompt.md](docs/ai/kickoff-prompt.md).

If these rules conflict with the official assessment brief, the brief wins. Say so when it happens.

## How we work

- The author must be able to explain and extend every line. If something can be simpler, make it simpler.
- Ask when a product decision is unclear. Do not guess silently.
- Stop at the end of every phase and wait for "go". Summarize in five lines: what we built,
  the main decision, the alternative and its trade-off.
- No invented numbers. Performance figures must come from something we ran.

## Tests

- Test first: one small failing test, shown failing for the right reason, then the simplest
  code that passes, then refactor if needed.
- One behaviour at a time. Test behaviour, not implementation.
- Do not mock our own database layer. Use PGlite.
- No real clock, network or random values in tests. Pass the date in.
- The unit suite finishes in seconds.

## Code

- TypeScript strict mode everywhere.
- Thin layers: route (HTTP only), service (rules, no framework), repository (SQL).
- Insight calculations happen in SQL, not by loading all rows into Node.
- Money is integer minor units plus a currency code. Never floating point. Not every currency has two decimals.
- Never add or average amounts in different currencies without converting them first.
- Salary records are never overwritten. A change is a new dated record.

## Commits

- Commit only when the author has agreed to it.
- Tests, type-check and lint pass before every commit. The only exception is a deliberate
  `test:` commit in the domain phase that contains just a failing test.
- In the domain phase, push each `test:` commit on its own and let CI fail before pushing the
  `feat:` commit that passes.
- Small, real commits as we go. Never squash, batch history at the end, or change dates.
- Prefixes include `test:`, `feat:`, `refactor:` and `docs:`. Add a body when there is a reason worth recording.
- Never commit API keys, database URLs, personal data, or the assessment `.docx`.

## AI log

- [docs/ai-workflow.md](docs/ai-workflow.md) is a short log: Asked, AI suggested, I decided, Checked by, Commit.
- When the author rejects or corrects the AI, or a test catches an AI mistake, draft an entry
  and show it to the author before adding it.
- Log only what really happened. Never invent an entry, or a reason on the author's behalf.
