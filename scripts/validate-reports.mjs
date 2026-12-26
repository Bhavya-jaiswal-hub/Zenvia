import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT_DIR = path.resolve(SCRIPT_DIR, '..');
const ALLOWED_TEST_TYPES = new Set(['in-house', 'external lab']);

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidIsoDate(value) {
  if (!isNonEmptyString(value)) return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

function isValidParameterValue(value) {
  if (typeof value === 'number') return Number.isFinite(value);
  return isNonEmptyString(value);
}

/**
 * Validates src/data/reports.json and checks every referenced PDF exists in public/reports/.
 * Throws an Error listing all validation failures if any entry is invalid.
 */
export function validateReports(rootDir = DEFAULT_ROOT_DIR) {
  const reportsPath = path.join(rootDir, 'src', 'data', 'reports.json');
  const publicDir = path.join(rootDir, 'public');
  const reportsPublicDir = path.join(publicDir, 'reports');
  const errors = [];

  if (!fs.existsSync(reportsPath)) {
    throw new Error(`Quality reports validation failed: missing file ${reportsPath}`);
  }

  let parsed;
  try {
    const raw = fs.readFileSync(reportsPath, 'utf8');
    parsed = JSON.parse(raw);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Quality reports validation failed: invalid JSON in src/data/reports.json (${msg})`);
  }

  if (!Array.isArray(parsed)) {
    throw new Error('Quality reports validation failed: src/data/reports.json must be a JSON array.');
  }

  parsed.forEach((entry, index) => {
    const prefix = `reports[${index}]`;
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      errors.push(`${prefix}: entry must be a JSON object.`);
      return;
    }

    if (!Array.isArray(entry.batches) || entry.batches.length === 0) {
      errors.push(`${prefix}.batches: must be a non-empty array of batch code strings.`);
    } else {
      entry.batches.forEach((batch, bIdx) => {
        if (!isNonEmptyString(batch)) {
          errors.push(`${prefix}.batches[${bIdx}]: must be a non-empty string.`);
        }
      });
    }

    if (!isValidIsoDate(entry.manufacturingDate)) {
      errors.push(`${prefix}.manufacturingDate: must be a valid YYYY-MM-DD date string.`);
    }

    if (!isNonEmptyString(entry.bestBefore)) {
      errors.push(`${prefix}.bestBefore: must be a non-empty string.`);
    }

    if (!isValidIsoDate(entry.testDate)) {
      errors.push(`${prefix}.testDate: must be a valid YYYY-MM-DD date string.`);
    }

    if (!ALLOWED_TEST_TYPES.has(entry.testType)) {
      errors.push(`${prefix}.testType: must be "in-house" or "external lab".`);
    }

    if (!isNonEmptyString(entry.labName)) {
      errors.push(`${prefix}.labName: must be a non-empty string.`);
    }

    if (!Array.isArray(entry.parameters) || entry.parameters.length === 0) {
      errors.push(`${prefix}.parameters: must be a non-empty array.`);
    } else {
      entry.parameters.forEach((param, pIdx) => {
        const pPrefix = `${prefix}.parameters[${pIdx}]`;
        if (typeof param !== 'object' || param === null || Array.isArray(param)) {
          errors.push(`${pPrefix}: must be an object.`);
          return;
        }
        if (!isNonEmptyString(param.name)) {
          errors.push(`${pPrefix}.name: missing or empty.`);
        }
        if (!isValidParameterValue(param.value)) {
          errors.push(`${pPrefix}.value: missing or empty.`);
        }
        if (!isNonEmptyString(param.unit)) {
          errors.push(`${pPrefix}.unit: missing or empty (use "-" if unitless).`);
        }
        if (!isNonEmptyString(param.permittedLimit)) {
          errors.push(`${pPrefix}.permittedLimit: missing or empty.`);
        }
      });
    }

    if (!isNonEmptyString(entry.pdfPath)) {
      errors.push(`${prefix}.pdfPath: must be a non-empty path under /reports/.`);
    } else {
      const normalizedPdf = entry.pdfPath.trim();
      if (!normalizedPdf.startsWith('/reports/') || !normalizedPdf.toLowerCase().endsWith('.pdf')) {
        errors.push(`${prefix}.pdfPath: must start with "/reports/" and end with ".pdf" (got "${normalizedPdf}").`);
      } else {
        const relativeFromPublic = normalizedPdf.slice(1);
        const resolvedPdfPath = path.resolve(publicDir, relativeFromPublic);
        const relativeFromReportsDir = path.relative(reportsPublicDir, resolvedPdfPath);
        if (
          relativeFromReportsDir.startsWith('..') ||
          path.isAbsolute(relativeFromReportsDir)
        ) {
          errors.push(`${prefix}.pdfPath: path traversal outside public/reports/ is not allowed.`);
        } else if (!fs.existsSync(resolvedPdfPath) || !fs.statSync(resolvedPdfPath).isFile()) {
          errors.push(
            `${prefix}.pdfPath: PDF file not found at public/${relativeFromPublic}.`,
          );
        }
      }
    }
  });

  if (errors.length > 0) {
    throw new Error(
      `Quality reports validation failed with ${errors.length} error(s):\n- ${errors.join('\n- ')}`,
    );
  }

  return parsed.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const count = validateReports();
    console.log(`[validate-reports] OK (${count} report${count === 1 ? '' : 's'} verified).`);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
