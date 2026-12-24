const format = new Intl.DateTimeFormat('ja-JP', { month: 'numeric', day: 'numeric', weekday: 'short', timeZone: 'UTC' });

/** YYYY-MM-DD を「12/24(木)」の形にする */
export const label = (day: string) => format.format(new Date(`${day}T00:00:00Z`));
