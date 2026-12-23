/**
 * Safe, zero-dependency build-time CSS & JS minifiers for frontend assets.
 * Runs only during plugin ZIP compilation so live WordPress pages incur zero CPU cost.
 */

export function minifyCss(input: string): string {
  if (!input) return '';
  // Extract quoted strings into placeholders so comments/whitespace inside content: "..." survive intact
  const strings: string[] = [];
  const tokenized = input.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, (match) => {
    const idx = strings.push(match) - 1;
    return `__BC_STR_${idx}__`;
  });

  const compacted = tokenized
    // Remove /* block comments */ outside quoted strings
    .replace(/\/\*[\s\S]*?\*\//g, '')
    // Collapse whitespace
    .replace(/\s+/g, ' ')
    // Tighten spaces around punctuation
    .replace(/\s*([{}:;,>~])\s*/g, '$1')
    // Preserve space inside @media / @supports `and (` / `or (` / `not (` without breaking CSS :not(...)
    .replace(/(^|[\s(,])(and|or|not)\(/gi, '$1$2 (')
    // Remove trailing semicolons before closing braces
    .replace(/;}/g, '}')
    .trim();

  return compacted.replace(/__BC_STR_(\d+)__/g, (_m, i) => strings[Number(i)] ?? '');
}

const REGEX_PRECEDING_KEYWORDS = new Set([
  'return',
  'case',
  'throw',
  'in',
  'instanceof',
  'typeof',
  'void',
  'delete',
  'new',
  'do',
  'else',
  'of',
  'yield',
  'await',
]);

const REGEX_PRECEDING_CHARS = new Set([
  '(',
  '[',
  '{',
  ',',
  ';',
  ':',
  '=',
  '!',
  '?',
  '&',
  '|',
  '^',
  '~',
  '+',
  '-',
  '*',
  '%',
  '<',
  '>',
  '\n',
]);

function canStartRegex(lastToken: string): boolean {
  if (!lastToken) return true;
  if (REGEX_PRECEDING_CHARS.has(lastToken)) return true;
  return REGEX_PRECEDING_KEYWORDS.has(lastToken);
}

/**
 * Conservative JS minifier that accurately preserves string literals, template literals,
 * and regular expression literals (including character classes containing '/') while
 * stripping comments, blank lines, and leading indentation.
 */
export function minifyJs(input: string): string {
  if (!input) return '';
  let out = '';
  let i = 0;
  const len = input.length;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inRegex = false;
  let inRegexClass = false;
  let lineStart = true;
  let lastToken = '';
  let wordBuf = '';

  const flushWord = () => {
    if (wordBuf) {
      lastToken = wordBuf;
      wordBuf = '';
    }
  };

  while (i < len) {
    const ch = input[i];
    const next = i + 1 < len ? input[i + 1] : '';

    if (inSingle) {
      out += ch;
      if (ch === '\\' && next) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === "'") {
        inSingle = false;
        lastToken = "'";
      }
      i += 1;
      continue;
    }

    if (inDouble) {
      out += ch;
      if (ch === '\\' && next) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '"') {
        inDouble = false;
        lastToken = '"';
      }
      i += 1;
      continue;
    }

    if (inTemplate) {
      out += ch;
      if (ch === '\\' && next) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '`') {
        inTemplate = false;
        lastToken = '`';
      }
      i += 1;
      continue;
    }

    if (inRegex) {
      out += ch;
      if (ch === '\\' && next) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '[') {
        inRegexClass = true;
      } else if (ch === ']') {
        inRegexClass = false;
      } else if (ch === '/' && !inRegexClass) {
        inRegex = false;
        lastToken = '/';
      }
      i += 1;
      continue;
    }

    // Strip /* ... */ block comments
    if (ch === '/' && next === '*') {
      flushWord();
      i += 2;
      while (i < len && !(input[i] === '*' && input[i + 1] === '/')) {
        i += 1;
      }
      i += 2;
      continue;
    }

    // Strip // line comments (only outside strings, templates, and regexes)
    if (ch === '/' && next === '/') {
      flushWord();
      i += 2;
      while (i < len && input[i] !== '\n') {
        i += 1;
      }
      continue;
    }

    // Detect start of regex literal vs division operator
    if (ch === '/') {
      flushWord();
      if (canStartRegex(lastToken)) {
        inRegex = true;
        inRegexClass = false;
        lineStart = false;
        out += ch;
        i += 1;
        continue;
      }
    }

    if (ch === "'") {
      flushWord();
      inSingle = true;
      lineStart = false;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '"') {
      flushWord();
      inDouble = true;
      lineStart = false;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '`') {
      flushWord();
      inTemplate = true;
      lineStart = false;
      out += ch;
      i += 1;
      continue;
    }

    if (ch === '\r') {
      i += 1;
      continue;
    }

    if (ch === '\n') {
      flushWord();
      if (out.length > 0 && out[out.length - 1] !== '\n') {
        out += '\n';
      }
      lineStart = true;
      i += 1;
      continue;
    }

    if (ch === ' ' || ch === '\t') {
      flushWord();
      if (lineStart) {
        i += 1;
        continue;
      }
      const prev = out[out.length - 1];
      if (prev && prev !== ' ' && prev !== '\n') {
        out += ' ';
      }
      i += 1;
      continue;
    }

    if (/[A-Za-z0-9_$]/.test(ch)) {
      wordBuf += ch;
    } else {
      flushWord();
      lastToken = ch;
    }

    lineStart = false;
    out += ch;
    i += 1;
  }

  return out
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')
    .trim();
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return `${kb.toFixed(kb >= 10 ? 1 : 2)} KB`;
}
