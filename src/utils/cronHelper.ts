import { RecurrenceFrequency } from '../types';

export function isRecurringActiveOnDate(
  dateStr: string,
  startDate: string,
  frequency: RecurrenceFrequency,
  endDate?: string
): boolean {
  if (!startDate || dateStr < startDate) return false;
  if (endDate && dateStr > endDate) return false;

  const target = new Date(dateStr + 'T00:00:00');
  const start = new Date(startDate + 'T00:00:00');

  if (frequency === 'monthly') {
    const startDay = start.getDate();
    const lastDayOfTargetMonth = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    const effectiveDay = Math.min(startDay, lastDayOfTargetMonth);
    return target.getDate() === effectiveDay;
  }

  if (frequency === 'weekly') {
    return target.getDay() === start.getDay();
  }

  if (frequency === 'yearly') {
    return target.getMonth() === start.getMonth() && target.getDate() === start.getDate();
  }

  return false;
}

export function formatFrequencyLabel(frequency: RecurrenceFrequency, startDate: string): string {
  const d = new Date(startDate + 'T00:00:00');
  if (frequency === 'monthly') {
    return `Monthly · day ${d.getDate()}`;
  }
  if (frequency === 'weekly') {
    const day = d.toLocaleDateString('en-GB', { weekday: 'short' });
    return `Weekly · ${day}`;
  }
  if (frequency === 'yearly') {
    const md = d.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' });
    return `Yearly · ${md}`;
  }
  return frequency;
}
