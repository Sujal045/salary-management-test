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

/** The weight says how common a country is among the employees. */
export const countries = [
  { code: 'US', name: 'United States', currencyCode: 'USD', weight: 30 },
  { code: 'IN', name: 'India', currencyCode: 'INR', weight: 22 },
  { code: 'GB', name: 'United Kingdom', currencyCode: 'GBP', weight: 12 },
  { code: 'DE', name: 'Germany', currencyCode: 'EUR', weight: 10 },
  { code: 'CA', name: 'Canada', currencyCode: 'CAD', weight: 8 },
  { code: 'FR', name: 'France', currencyCode: 'EUR', weight: 7 },
  { code: 'JP', name: 'Japan', currencyCode: 'JPY', weight: 6 },
  { code: 'SG', name: 'Singapore', currencyCode: 'SGD', weight: 5 },
]

export const jobTitles = [
  { name: 'Software Engineer', department: 'Engineering', weight: 20 },
  { name: 'Senior Software Engineer', department: 'Engineering', weight: 12 },
  { name: 'Engineering Manager', department: 'Engineering', weight: 4 },
  { name: 'Sales Representative', department: 'Sales', weight: 14 },
  { name: 'Sales Manager', department: 'Sales', weight: 4 },
  { name: 'Support Agent', department: 'Customer Support', weight: 18 },
  { name: 'Support Manager', department: 'Customer Support', weight: 3 },
  { name: 'Marketing Specialist', department: 'Marketing', weight: 7 },
  { name: 'Accountant', department: 'Finance', weight: 6 },
  { name: 'Financial Analyst', department: 'Finance', weight: 5 },
  { name: 'HR Specialist', department: 'Human Resources', weight: 4 },
  { name: 'Recruiter', department: 'Human Resources', weight: 3 },
]
