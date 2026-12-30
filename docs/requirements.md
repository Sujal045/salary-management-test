# Requirements: Employee Salary Management

## Goal

ACME's HR team keeps salary data for 10,000 employees in several countries in Excel, which is
tedious. This web app lets the HR Manager manage it in one place and answer questions about pay.

**User:** one HR Manager. **Salary** means yearly gross base pay in the local currency.

## Features

1. **Find employees.** Search by name or email; filter by country, department and job title; sort;
   move through pages. Sorting by salary needs one country selected, so currencies are never mixed.
2. **Add and edit an employee.** Errors appear beside the field. If the record changed since it
   was opened, the save is refused with a clear message.
3. **Change a salary.** Each change is a new dated record with a reason. Nothing is overwritten,
   and the history is visible. A future raise counts only from its date.
4. **Answer pay questions.**
   - By country: how many people, total yearly pay, and median, minimum, average and maximum salary?
   - What do we pay for a job title in a country?
   - Who is paid more than 40% above or below the median for their job title and country?
     Groups under 5 people are not judged.
5. **Sample data.** A seed script creates the same 10,000 made-up employees every time.

## Rules for the figures

- Country figures use the local currency. Organization-wide totals are converted to USD with a
  fixed rate table, and its "as of" date is shown on screen.
- The median comes first, and every figure shows how many people are behind it.

## Left out, and why

| Left out | Why |
| --- | --- |
| Payroll, tax, payslips | A different product with legal rules for each country |
| Approval workflows | There is one user, so nobody to approve |
| Login, roles, permissions | One persona. **Risk:** anyone with the URL can read and change data, so it holds only made-up data |
| Live exchange rates | Totals would move without any pay change |
| Bonus and equity | Base pay answers the questions above |
| Leavers and deletion | Not in the brief. **Limit:** someone who leaves still counts in the figures |
| Moving to another country | Changes the currency of the whole salary history |

**If time allows:** export the filtered list to CSV, then import CSV with errors shown per row.

## Done when

The app is deployed and working with 10,000 employees, the core rules are covered by fast
tests, and a short demo video is linked from the README.
