import type { RawLabelExtraction, VerdictStatus } from '../types';

export interface ComputedVerdict {
  status: VerdictStatus;
  /** Exact user-facing verdict headline: "Looks OK" | "Expired" | "Couldn't verify" */
  label: string;
  /** Short helper line under headline (e.g. "Check the label yourself" for unverified) */
  subline: string | null;
  /** True when only PAO months were detected and the user must pick an opened date */
  needsOpenedDate: boolean;
  paoMonths: number | null;
  productName: string;
  /** Formatted "Mon YYYY" (e.g. "Aug 2027") for minimalist Library cards, or "" */
  validUntilMonthYear: string;
  /** Structured exact dates shown in the Reasoning drawer — guaranteed to match verdict */
  dates: {
    manufactured: string;
    shelfLifeOrPao: string;
    validUntil: string;
    today: string;
  };
  /** Concise deterministic explanation derived strictly from the JS calculation */
  summary: string;
  /** True when photo appears blurry/dark/unreadable so UI can show a focus/lighting tip */
  suggestRetakeTip: boolean;
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function isValidIsoDate(iso: string | null | undefined): iso is string {
  if (!iso || typeof iso !== 'string') return false;
  const trimmed = iso.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const [y, m, d] = trimmed.split('-').map(Number);
  if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function formatIsoFullDate(iso: string): string {
  if (!isValidIsoDate(iso)) return 'Not available';
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${SHORT_MONTHS[m - 1]} ${y}`;
}

export function formatIsoMonthYear(iso: string): string {
  if (!isValidIsoDate(iso)) return '';
  const [y, m] = iso.split('-').map(Number);
  return `${FULL_MONTHS[m - 1]} ${y}`;
}

/**
 * Adds a positive number of months to a YYYY-MM-DD ISO date safely,
 * clamping month-end overflow (e.g., Jan 31 + 1 month -> Feb 28/29).
 */
export function addMonthsToIsoDate(iso: string, months: number): string | null {
  if (!isValidIsoDate(iso) || !Number.isFinite(months) || months <= 0) return null;
  const [year, month, day] = iso.split('-').map(Number);
  const wholeMonths = Math.floor(months);
  const extraDays = Math.round((months - wholeMonths) * 30);

  const totalZeroBasedMonths = (month - 1) + wholeMonths;
  const targetYear = year + Math.floor(totalZeroBasedMonths / 12);
  const targetMonthIndex = ((totalZeroBasedMonths % 12) + 12) % 12;
  const maxDayInTargetMonth = new Date(Date.UTC(targetYear, targetMonthIndex + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, maxDayInTargetMonth);

  const result = new Date(Date.UTC(targetYear, targetMonthIndex, clampedDay + extraDays));
  const ry = result.getUTCFullYear();
  const rm = String(result.getUTCMonth() + 1).padStart(2, '0');
  const rd = String(result.getUTCDate()).padStart(2, '0');
  return `${ry}-${rm}-${rd}`;
}

function diffDaysIso(aIso: string, bIso: string): number {
  const [ay, am, ad] = aIso.split('-').map(Number);
  const [by, bm, bd] = bIso.split('-').map(Number);
  const aMs = Date.UTC(ay, am - 1, ad);
  const bMs = Date.UTC(by, bm - 1, bd);
  return Math.round((aMs - bMs) / 86_400_000);
}

/**
 * Deterministic JavaScript Verdict Calculator.
 * Gemini ONLY supplies raw extracted fields; all expiry math and safety verdicts
 * happen strictly here in JavaScript so the Reasoning drawer can never contradict the verdict.
 */
export function evaluateLabelVerdict(
  raw: RawLabelExtraction,
  todayIso: string,
  openedDateIso?: string | null
): ComputedVerdict {
  const safeTodayIso = isValidIsoDate(todayIso) ? todayIso : new Date().toISOString().slice(0, 10);
  const todayFormatted = formatIsoFullDate(safeTodayIso);
  const productName = (raw.product_name || 'Scanned Product').trim();

  const mfg = isValidIsoDate(raw.manufacture_date) ? raw.manufacture_date : null;
  const printedExp = isValidIsoDate(raw.printed_expiry_date) ? raw.printed_expiry_date : null;
  const shelfLife =
    typeof raw.shelf_life_months === 'number' && Number.isFinite(raw.shelf_life_months) && raw.shelf_life_months > 0
      ? raw.shelf_life_months
      : null;
  const pao =
    typeof raw.pao_months === 'number' && Number.isFinite(raw.pao_months) && raw.pao_months > 0
      ? raw.pao_months
      : null;
  const opened = isValidIsoDate(openedDateIso) ? openedDateIso : null;

  const manufacturedLabel = mfg ? formatIsoFullDate(mfg) : 'Not printed';
  const shelfLifeOrPaoLabel = shelfLife
    ? `${shelfLife} ${shelfLife === 1 ? 'month' : 'months'}`
    : pao
      ? opened
        ? `${pao}M after opening (opened ${formatIsoFullDate(opened)})`
        : `${pao}M after opening (PAO)`
      : 'Not printed';

  const makeUnverified = (summary: string, suggestRetakeTip = false): ComputedVerdict => ({
    status: 'unverified',
    label: "Couldn't verify",
    subline: 'Check the label yourself',
    needsOpenedDate: false,
    paoMonths: pao,
    productName,
    validUntilMonthYear: '',
    dates: {
      manufactured: manufacturedLabel,
      shelfLifeOrPao: shelfLifeOrPaoLabel,
      validUntil: 'Unavailable',
      today: todayFormatted,
    },
    summary,
    suggestRetakeTip,
  });

  // Rule (d): Low confidence cannot produce a verified pass/fail verdict
  if (raw.confidence === 'low') {
    return makeUnverified(
      "Couldn't verify — the label text was too faint, dark, or blurry to read reliably. Check the label yourself.",
      true
    );
  }

  // Conflict check: manufacture date in the future (allowing 1-day timezone buffer)
  if (mfg && diffDaysIso(mfg, safeTodayIso) > 1) {
    return makeUnverified(
      "Couldn't verify — the detected manufacture date is in the future, which looks conflicting. Check the label yourself."
    );
  }

  // Conflict check: printed expiry date earlier than manufacture date
  if (mfg && printedExp && printedExp < mfg) {
    return makeUnverified(
      "Couldn't verify — the printed expiry date appears earlier than the manufacture date. Check the label yourself."
    );
  }

  // Helper to build final Looks OK / Expired result cleanly from a verified validUntilIso
  const buildFinal = (validUntilIso: string, basisNote: string): ComputedVerdict => {
    const isOk = validUntilIso >= safeTodayIso;
    const validUntilFormatted = formatIsoFullDate(validUntilIso);
    const validUntilMonthYear = formatIsoMonthYear(validUntilIso);

    return {
      status: isOk ? 'ok' : 'expired',
      label: isOk ? 'Looks OK' : 'Expired',
      subline: null,
      needsOpenedDate: false,
      paoMonths: pao,
      productName,
      validUntilMonthYear,
      dates: {
        manufactured: manufacturedLabel,
        shelfLifeOrPao: shelfLifeOrPaoLabel,
        validUntil: validUntilFormatted,
        today: todayFormatted,
      },
      summary: isOk
        ? `${basisNote} Valid until ${validUntilFormatted}, which is on or after today (${todayFormatted}).`
        : `${basisNote} Valid until ${validUntilFormatted}, which is before today (${todayFormatted}).`,
      suggestRetakeTip: false,
    };
  };

  // Rule (a): Printed expiry date exists -> compare directly with today's date
  if (printedExp) {
    // Detect extreme conflict if mfg + shelfLife disagrees with printedExp by over 24 months
    if (mfg && shelfLife) {
      const calcExp = addMonthsToIsoDate(mfg, shelfLife);
      if (calcExp && Math.abs(diffDaysIso(printedExp, calcExp)) > 730) {
        return makeUnverified(
          "Couldn't verify — the printed expiry date and shelf-life calculation conflict significantly. Check the label yourself."
        );
      }
    }
    return buildFinal(printedExp, 'Based on the printed expiry date:');
  }

  // Rule (b): Manufacture date + shelf life months -> add shelf_life_months and compare
  if (mfg && shelfLife) {
    const computedExp = addMonthsToIsoDate(mfg, shelfLife);
    if (computedExp) {
      return buildFinal(
        computedExp,
        `Calculated from ${formatIsoFullDate(mfg)} + ${shelfLife} ${shelfLife === 1 ? 'month' : 'months'}:`
      );
    }
  }

  // Rule (c): PAO months only (e.g., 12M) -> ask user "When did you open it?" and calculate from opened date
  if (pao) {
    if (!opened) {
      return {
        status: 'unverified',
        label: "Couldn't verify",
        subline: 'Enter the date you opened this product',
        needsOpenedDate: true,
        paoMonths: pao,
        productName,
        validUntilMonthYear: '',
        dates: {
          manufactured: manufacturedLabel,
          shelfLifeOrPao: `${pao}M after opening (PAO)`,
          validUntil: 'Waiting for opened date',
          today: todayFormatted,
        },
        summary: `This label uses a ${pao}M Period After Opening symbol. Select when you opened it to calculate the valid-until date.`,
        suggestRetakeTip: false,
      };
    }

    if (opened > safeTodayIso) {
      return makeUnverified(
        "Couldn't verify — the opened date selected is in the future. Pick a date on or before today."
      );
    }

    const computedPaoExp = addMonthsToIsoDate(opened, pao);
    if (computedPaoExp) {
      return buildFinal(
        computedPaoExp,
        `Calculated from opened date (${formatIsoFullDate(opened)}) + ${pao}M PAO:`
      );
    }
  }

  // Rule (d): Missing or unreadable fields -> third state "Couldn't verify"
  return makeUnverified(
    "Couldn't verify — no clear expiry date, shelf life, or PAO symbol was found on this side of the label. Check the label yourself.",
    true
  );
}
