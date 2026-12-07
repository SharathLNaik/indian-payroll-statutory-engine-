/**
 * Global Typography Verification Utility
 * 
 * Inspects and verifies that all UI elements—including tables, buttons,
 * dashboard KPIs, headings, and input controls—consistently apply the
 * 'Inter' font-family across the application.
 */

export interface ElementAuditDetail {
  element: Element;
  tagName: string;
  className: string;
  computedFontFamily: string;
  category: string;
  hasInter: boolean;
  sampleText: string;
}

export interface CategoryReport {
  category: string;
  total: number;
  passed: number;
  failed: number;
  passRate: string;
  dominantFont: string;
}

export interface TypographyAuditResult {
  timestamp: string;
  totalElementsScanned: number;
  totalPassed: number;
  totalFailed: number;
  overallPassRate: string;
  isUniform: boolean;
  categories: Record<string, CategoryReport>;
  failedElements: ElementAuditDetail[];
}

export interface AuditOptions {
  root?: Element | Document;
  logToConsole?: boolean;
  includeGeneralText?: boolean;
}

/**
 * Normalizes font-family string and checks if 'Inter' is present.
 */
export function hasInterFont(fontFamily: string): boolean {
  if (!fontFamily) return false;
  // Computed styles often return '"Inter"', 'Inter', or "'Inter', sans-serif"
  const normalized = fontFamily.toLowerCase();
  return (
    normalized.includes('inter') ||
    normalized.startsWith('"inter"') ||
    normalized.startsWith("'inter'")
  );
}

/**
 * Categorizes a DOM element based on its role or tag name.
 */
function categorizeElement(el: Element): string {
  const tag = el.tagName.toLowerCase();
  const cls = (el.className || '').toString().toLowerCase();

  if (['table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td'].includes(tag) || cls.includes('table')) {
    return 'Tables & Data Grids';
  }
  if (tag === 'button' || el.getAttribute('role') === 'button' || cls.includes('btn')) {
    return 'Buttons & Actions';
  }
  if (
    cls.includes('kpi') ||
    cls.includes('metric') ||
    cls.includes('stat') ||
    cls.includes('tabular-nums') ||
    el.hasAttribute('data-kpi')
  ) {
    return 'Dashboard KPIs & Metrics';
  }
  if (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(tag)) {
    return 'Headings & Titles';
  }
  if (['input', 'select', 'textarea', 'label'].includes(tag)) {
    return 'Form Controls & Inputs';
  }
  if (['header', 'footer', 'nav', 'aside'].includes(tag) || cls.includes('sidebar') || cls.includes('nav')) {
    return 'Navigation & Layout';
  }
  if (cls.includes('badge') || cls.includes('chip') || cls.includes('tag')) {
    return 'Badges & Indicators';
  }
  return 'General UI Elements';
}

/**
 * Inspects all targeted UI elements in the application.
 */
export function inspectTypography(options: AuditOptions = {}): TypographyAuditResult {
  const {
    root = document,
    logToConsole = false,
    includeGeneralText = true,
  } = options;

  if (typeof window === 'undefined' || !root) {
    return {
      timestamp: new Date().toISOString(),
      totalElementsScanned: 0,
      totalPassed: 0,
      totalFailed: 0,
      overallPassRate: '0%',
      isUniform: false,
      categories: {},
      failedElements: [],
    };
  }

  // Targeted selector query covering all vital UI components
  const selectors = [
    'table', 'th', 'td',
    'button', '[role="button"]',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'input', 'select', 'textarea', 'label',
    '[class*="kpi"]', '[class*="metric"]', '[class*="stat"]', '.tabular-nums',
    '[class*="badge"]', '[class*="card"]',
    'header', 'footer', 'nav',
  ];

  if (includeGeneralText) {
    selectors.push('p', 'span', 'strong', 'div > span');
  }

  const elements = Array.from(root.querySelectorAll(selectors.join(',')));
  const uniqueElements = Array.from(new Set(elements));

  const categoryStats: Record<string, { total: number; passed: number; failed: number; fonts: Record<string, number> }> = {};
  const failedElements: ElementAuditDetail[] = [];
  let totalPassed = 0;

  for (const el of uniqueElements) {
    // Skip hidden or empty structural wrappers
    if (!(el instanceof HTMLElement)) continue;
    if (el.offsetWidth === 0 && el.offsetHeight === 0 && !el.textContent?.trim()) continue;

    const computed = window.getComputedStyle(el);
    const fontFamily = computed.fontFamily || '';
    const hasInter = hasInterFont(fontFamily);
    const category = categorizeElement(el);

    if (!categoryStats[category]) {
      categoryStats[category] = { total: 0, passed: 0, failed: 0, fonts: {} };
    }

    categoryStats[category].total += 1;
    categoryStats[category].fonts[fontFamily] = (categoryStats[category].fonts[fontFamily] || 0) + 1;

    if (hasInter) {
      categoryStats[category].passed += 1;
      totalPassed += 1;
    } else {
      categoryStats[category].failed += 1;
      const textPreview = (el.textContent || '').trim().slice(0, 35);
      failedElements.push({
        element: el,
        tagName: el.tagName.toLowerCase(),
        className: el.className ? String(el.className).slice(0, 50) : '',
        computedFontFamily: fontFamily,
        category,
        hasInter: false,
        sampleText: textPreview || '(no text content)',
      });
    }
  }

  const totalScanned = uniqueElements.length;
  const totalFailed = totalScanned - totalPassed;
  const overallPassRate = totalScanned > 0 ? `${((totalPassed / totalScanned) * 100).toFixed(1)}%` : '100%';

  const categories: Record<string, CategoryReport> = {};
  for (const [catName, stats] of Object.entries(categoryStats)) {
    // Find dominant font
    let dominantFont = 'None';
    let maxCount = 0;
    for (const [font, count] of Object.entries(stats.fonts)) {
      if (count > maxCount) {
        maxCount = count;
        dominantFont = font;
      }
    }

    categories[catName] = {
      category: catName,
      total: stats.total,
      passed: stats.passed,
      failed: stats.failed,
      passRate: stats.total > 0 ? `${((stats.passed / stats.total) * 100).toFixed(1)}%` : '100%',
      dominantFont,
    };
  }

  const result: TypographyAuditResult = {
    timestamp: new Date().toISOString(),
    totalElementsScanned: totalScanned,
    totalPassed,
    totalFailed,
    overallPassRate,
    isUniform: totalFailed === 0,
    categories,
    failedElements,
  };

  if (logToConsole) {
    printAuditReport(result);
  }

  return result;
}

/**
 * Pretty prints the typography audit report in browser console.
 */
function printAuditReport(result: TypographyAuditResult): void {
  const badgeStyle = result.isUniform
    ? 'background: #10b981; color: white; padding: 2px 8px; border-radius: 4px; font-weight: bold;'
    : 'background: #f59e0b; color: black; padding: 2px 8px; border-radius: 4px; font-weight: bold;';

  console.groupCollapsed(
    `%c[Typography Audit]%c 'Inter' Font Consistency: ${result.overallPassRate} (${result.totalPassed}/${result.totalElementsScanned} elements verified)`,
    badgeStyle,
    'color: inherit;'
  );

  console.log('Audit Timestamp:', result.timestamp);
  console.log('Uniform Consistency:', result.isUniform ? '✅ 100% Uniform' : '⚠️ Deviations Detected');

  // Category breakdown table
  console.table(
    Object.values(result.categories).map((c) => ({
      Category: c.category,
      Total: c.total,
      Passed: c.passed,
      Failed: c.failed,
      'Pass Rate': c.passRate,
      'Dominant Font Family': c.dominantFont,
    }))
  );

  if (result.failedElements.length > 0) {
    console.warn(`[Typography Audit] Found ${result.failedElements.length} elements without 'Inter' font:`, result.failedElements);
  } else {
    console.info("✨ [Typography Audit] All inspected UI elements (tables, buttons, KPIs, headings, forms) cleanly inherit 'Inter'.");
  }

  console.groupEnd();
}

/**
 * Initializes the global window utility so developers and testers
 * can run `window.__verifyTypography()` directly in the browser console.
 */
export function initGlobalTypographyInspector(): void {
  if (typeof window === 'undefined') return;

  // Expose global methods
  (window as any).__verifyTypography = (logToConsole = true) => {
    return inspectTypography({ logToConsole });
  };

  (window as any).__inspectTypography = (selector?: string) => {
    const root = selector ? document.querySelector(selector) || document : document;
    return inspectTypography({ root, logToConsole: true });
  };

  // Run a quiet verification check once DOM is ready
  if (document.readyState === 'complete') {
    setTimeout(() => inspectTypography({ logToConsole: false }), 500);
  } else {
    window.addEventListener('load', () => {
      setTimeout(() => inspectTypography({ logToConsole: false }), 500);
    });
  }
}
