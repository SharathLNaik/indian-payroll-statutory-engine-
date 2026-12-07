import { AddonComponent, MasterPayrollRow, MonthlyRecordStore } from '../types/payroll';

const STORAGE_PREFIX = 'payroll_archive_v1_';
const ACTIVE_MONTH_KEY = 'payroll_active_month_v1';
const ADDONS_PREFIX = 'payroll_addons_v1_';

export const FINANCIAL_YEARS = [
  {
    label: 'FY 2026-27',
    months: [
      'April 2026',
      'May 2026',
      'June 2026',
      'July 2026',
      'August 2026',
      'September 2026',
      'October 2026',
      'November 2026',
      'December 2026',
      'January 2027',
      'February 2027',
      'March 2027',
    ],
  },
  {
    label: 'FY 2025-26',
    months: [
      'April 2025',
      'May 2025',
      'June 2025',
      'July 2025',
      'August 2025',
      'September 2025',
      'October 2025',
      'November 2025',
      'December 2025',
      'January 2026',
      'February 2026',
      'March 2026',
    ],
  },
  {
    label: 'FY 2024-25',
    months: [
      'April 2024',
      'May 2024',
      'June 2024',
      'July 2024',
      'August 2024',
      'September 2024',
      'October 2024',
      'November 2024',
      'December 2024',
      'January 2025',
      'February 2025',
      'March 2025',
    ],
  },
  {
    label: 'FY 2023-24',
    months: [
      'April 2023',
      'May 2023',
      'June 2023',
      'July 2023',
      'August 2023',
      'September 2023',
      'October 2023',
      'November 2023',
      'December 2023',
      'January 2024',
      'February 2024',
      'March 2024',
    ],
  },
  {
    label: 'FY 2022-23',
    months: [
      'April 2022',
      'May 2022',
      'June 2022',
      'July 2022',
      'August 2022',
      'September 2022',
      'October 2022',
      'November 2022',
      'December 2022',
      'January 2023',
      'February 2023',
      'March 2023',
    ],
  },
  {
    label: 'FY 2021-22',
    months: [
      'April 2021',
      'May 2021',
      'June 2021',
      'July 2021',
      'August 2021',
      'September 2021',
      'October 2021',
      'November 2021',
      'December 2021',
      'January 2022',
      'February 2022',
      'March 2022',
    ],
  },
];

export function getFinancialYearForMonth(monthYear: string): string {
  for (const fy of FINANCIAL_YEARS) {
    if (fy.months.includes(monthYear)) {
      return fy.label;
    }
  }
  return 'FY 2026-27';
}

export function saveMonthStore(store: MonthlyRecordStore): void {
  try {
    const key = `${STORAGE_PREFIX}${store.monthYear}`;
    localStorage.setItem(key, JSON.stringify(store));
  } catch (e) {
    console.warn('Storage quota exceeded or error writing to localStorage', e);
  }
}

export function getMonthStore(monthYear: string): MonthlyRecordStore | null {
  try {
    const key = `${STORAGE_PREFIX}${monthYear}`;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function listSavedMonths(): string[] {
  const result: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) {
        result.push(k.replace(STORAGE_PREFIX, ''));
      }
    }
  } catch (e) {
    console.warn('Error reading stored months', e);
  }
  return result;
}

export function getActiveMonth(): string {
  try {
    return localStorage.getItem(ACTIVE_MONTH_KEY) || 'September 2026';
  } catch {
    return 'September 2026';
  }
}

export function setActiveMonth(monthYear: string): void {
  try {
    localStorage.setItem(ACTIVE_MONTH_KEY, monthYear);
  } catch (e) {
    console.warn('Error setting active month', e);
  }
}

export function getSavedAddonComponents(monthYear: string): AddonComponent[] {
  try {
    const raw = localStorage.getItem(`${ADDONS_PREFIX}${monthYear}`);
    if (raw) {
      return JSON.parse(raw);
    }
    // Default initial sample addon for demonstration if none saved
    return [
      {
        id: 'addon_special_bonus',
        name: 'Festive / Special Project Bonus',
        columnKey: 'Special_Bonus',
        type: 'EARNING',
        affectsGross: true,
        affectsEpfWages: false,
        affectsEsiWages: true,
        isTaxable: true,
        monthYear: monthYear,
        isActive: true,
        description: 'Quarterly discretionary performance bonus added this month',
      },
      {
        id: 'addon_health_wellness',
        name: 'Gym & Wellness Deduction',
        columnKey: 'Health_Wellness_Ded',
        type: 'DEDUCTION',
        affectsGross: false,
        affectsEpfWages: false,
        affectsEsiWages: false,
        isTaxable: false,
        monthYear: monthYear,
        isActive: true,
        description: 'Voluntary monthly corporate wellness club deduction',
      },
    ];
  } catch {
    return [];
  }
}

export function saveAddonComponents(monthYear: string, addons: AddonComponent[]): void {
  try {
    localStorage.setItem(`${ADDONS_PREFIX}${monthYear}`, JSON.stringify(addons));
  } catch (e) {
    console.warn('Error saving addon components', e);
  }
}

