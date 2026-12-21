export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date + (date.length === 10 ? 'T00:00:00' : '')) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr + (dateStr.length === 10 ? 'T00:00:00' : ''));
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatDisplayDateWithYear(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr + (dateStr.length === 10 ? 'T00:00:00' : ''));
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getTodayDateString(): string {
  return formatDate(new Date());
}

export function getRelativeDateLabel(dateStr: string, todayStr: string): {
  label: string;
  state: 'overdue' | 'today' | 'soon' | 'future';
} {
  if (!dateStr) return { label: '', state: 'future' };
  const target = new Date(dateStr + 'T00:00:00');
  const today = new Date(todayStr + 'T00:00:00');
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      label: diffDays === -1 ? 'Yesterday' : `${Math.abs(diffDays)}d ago`,
      state: 'overdue',
    };
  }
  if (diffDays === 0) return { label: 'Today', state: 'today' };
  if (diffDays === 1) return { label: 'Tomorrow', state: 'soon' };
  if (diffDays <= 6) return { label: `In ${diffDays}d`, state: 'soon' };
  return { label: formatDisplayDate(dateStr), state: 'future' };
}

export function formatEuro(amount: number, decimals: number = 2): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `€${safe.toLocaleString('en-IE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatEuroCompact(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (Math.abs(safe) >= 1000) {
    return `€${(safe / 1000).toFixed(1)}k`;
  }
  return `€${Math.round(safe)}`;
}
