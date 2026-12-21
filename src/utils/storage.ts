import { AppData } from '../types';

const STORAGE_KEY = 'termlog_data_v2';

export const EMPTY_APP_DATA: AppData = {
  expenses: [],
  recurring: [],
  tasks: [],
  events: [],
  stores: [],
};

function normalizeStores(raw: unknown): string[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [];
  }
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveAppData(EMPTY_APP_DATA);
      return EMPTY_APP_DATA;
    }
    const parsed = JSON.parse(raw);
    return {
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      recurring: Array.isArray(parsed.recurring) ? parsed.recurring : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      events: Array.isArray(parsed.events) ? parsed.events : [],
      stores: normalizeStores(parsed.stores),
    };
  } catch (err) {
    console.warn('Failed to load local data, resetting to empty state', err);
    return EMPTY_APP_DATA;
  }
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to save to local storage', err);
  }
}

export function exportDataAsJson(data: AppData): void {
  const jsonStr = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `termlog-backup-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importDataFromJson(jsonStr: string): AppData {
  const parsed = JSON.parse(jsonStr);
  if (!parsed || typeof parsed !== 'object' || (!Array.isArray(parsed.expenses) && !Array.isArray(parsed.tasks))) {
    throw new Error('Invalid TermLog backup file');
  }
  const appData: AppData = {
    expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
    recurring: Array.isArray(parsed.recurring) ? parsed.recurring : [],
    tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
    events: Array.isArray(parsed.events) ? parsed.events : [],
    stores: normalizeStores(parsed.stores),
  };
  saveAppData(appData);
  return appData;
}
