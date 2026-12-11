const arabicDateFormatter = new Intl.DateTimeFormat('ar-u-ca-gregory', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
  year: 'numeric',
});

export function formatOpportunityDate(value: string): string {
  return arabicDateFormatter.format(new Date(`${value}T00:00:00.000Z`));
}
