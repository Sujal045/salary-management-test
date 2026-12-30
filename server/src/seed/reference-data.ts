/**
 * Fixed rates from the European Central Bank for 30 December 2026, turned into US dollars.
 * https://www.ecb.europa.eu/stats/eurofxref/
 */
const rateAsOf = '2026-12-30'
export const currencies = [
  { code: 'USD', minorDigits: 2, usdMicrosPerUnit: 1_000_000, rateAsOf },
  { code: 'CAD', minorDigits: 2, usdMicrosPerUnit: 692_479, rateAsOf },
  { code: 'GBP', minorDigits: 2, usdMicrosPerUnit: 1_269_893, rateAsOf },
  { code: 'EUR', minorDigits: 2, usdMicrosPerUnit: 1_059_700, rateAsOf },
  { code: 'INR', minorDigits: 2, usdMicrosPerUnit: 10_675, rateAsOf },
  { code: 'JPY', minorDigits: 0, usdMicrosPerUnit: 6_153, rateAsOf },
  { code: 'SGD', minorDigits: 2, usdMicrosPerUnit: 767_899, rateAsOf },
]

/**
 * The weight says how common a country is among the employees.
 * payLevel turns typical US pay in dollars into typical local pay, so 0.52 means 52,000 GBP for 100,000 USD.
 * These levels are invented to look plausible. They are not survey data.
 */
export const countries = [
  { code: 'US', name: 'United States', currencyCode: 'USD', weight: 30, payLevel: 1, roundTo: 100 },
  { code: 'IN', name: 'India', currencyCode: 'INR', weight: 22, payLevel: 18, roundTo: 1_000 },
  { code: 'GB', name: 'United Kingdom', currencyCode: 'GBP', weight: 12, payLevel: 0.52, roundTo: 100 },
  { code: 'DE', name: 'Germany', currencyCode: 'EUR', weight: 10, payLevel: 0.62, roundTo: 100 },
  { code: 'CA', name: 'Canada', currencyCode: 'CAD', weight: 8, payLevel: 0.95, roundTo: 100 },
  { code: 'FR', name: 'France', currencyCode: 'EUR', weight: 7, payLevel: 0.47, roundTo: 100 },
  { code: 'JP', name: 'Japan', currencyCode: 'JPY', weight: 6, payLevel: 62, roundTo: 10_000 },
  { code: 'SG', name: 'Singapore', currencyCode: 'SGD', weight: 5, payLevel: 0.85, roundTo: 100 },
]

/** usPay is typical yearly pay in the United States, in dollars. Invented to look plausible. */
export const jobTitles = [
  { name: 'Software Engineer', department: 'Engineering', weight: 20, usPay: 115_000 },
  { name: 'Senior Software Engineer', department: 'Engineering', weight: 12, usPay: 155_000 },
  { name: 'Engineering Manager', department: 'Engineering', weight: 4, usPay: 185_000 },
  { name: 'Sales Representative', department: 'Sales', weight: 14, usPay: 70_000 },
  { name: 'Sales Manager', department: 'Sales', weight: 4, usPay: 120_000 },
  { name: 'Support Agent', department: 'Customer Support', weight: 18, usPay: 48_000 },
  { name: 'Support Manager', department: 'Customer Support', weight: 3, usPay: 82_000 },
  { name: 'Marketing Specialist', department: 'Marketing', weight: 7, usPay: 72_000 },
  { name: 'Accountant', department: 'Finance', weight: 6, usPay: 75_000 },
  { name: 'Financial Analyst', department: 'Finance', weight: 5, usPay: 88_000 },
  { name: 'HR Specialist', department: 'Human Resources', weight: 4, usPay: 68_000 },
  { name: 'Recruiter', department: 'Human Resources', weight: 3, usPay: 70_000 },
]
