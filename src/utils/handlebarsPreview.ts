export interface HandlebarsRenderResult {
  html: string;
  error: string | null;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolvePath(context: Record<string, unknown>, rawPath: string): unknown {
  const path = rawPath.trim();
  if (path === 'this') return context['this'] ?? context;
  const cleaned = path.startsWith('this.') ? path.slice(5) : path;
  const parts = cleaned.split('.');
  let current: unknown = context;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return current;
}

function isTruthy(val: unknown): boolean {
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val === 'string') return val.trim() !== '' && val.toLowerCase() !== 'false';
  return Boolean(val);
}

function parseLiteralOrPath(token: string, context: Record<string, unknown>): unknown {
  const trimmed = token.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  if (!Number.isNaN(Number(trimmed)) && trimmed !== '') {
    return Number(trimmed);
  }
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  return resolvePath(context, trimmed);
}

function renderTemplateBlock(template: string, context: Record<string, unknown>): string {
  let output = template;

  // 1. Handle {{#each key}}...{{/each}}
  const eachRegex = /\{\{#each\s+([a-zA-Z0-9_.]+)\}\}([\s\S]*?)\{\{\/each\}\}/g;
  output = output.replace(eachRegex, (_match, key: string, inner: string) => {
    const list = resolvePath(context, key);
    if (!Array.isArray(list)) return '';
    return list
      .map((item, idx) => {
        const childCtx: Record<string, unknown> = {
          ...context,
          ...(typeof item === 'object' && item !== null ? (item as Record<string, unknown>) : { this: item }),
          '@index': idx,
          '@first': idx === 0,
          '@last': idx === list.length - 1,
        };
        return renderTemplateBlock(inner, childCtx);
      })
      .join('');
  });

  // 2. Handle {{#compare left "op" right}}...{{else}}...{{/compare}}
  const compareRegex =
    /\{\{#compare\s+([^\s}]+)\s+["']?(===|==|!==|!=|>=|<=|>|<)["']?\s+([^\s}]+)\}\}([\s\S]*?)\{\{\/compare\}\}/g;
  output = output.replace(
    compareRegex,
    (_match, leftRaw: string, op: string, rightRaw: string, inner: string) => {
      const left = parseLiteralOrPath(leftRaw, context);
      const right = parseLiteralOrPath(rightRaw, context);
      let passed = false;
      switch (op) {
        case '===':
          passed = left === right;
          break;
        case '==':
          passed = String(left) === String(right);
          break;
        case '!==':
          passed = left !== right;
          break;
        case '!=':
          passed = String(left) !== String(right);
          break;
        case '>':
          passed = Number(left) > Number(right);
          break;
        case '>=':
          passed = Number(left) >= Number(right);
          break;
        case '<':
          passed = Number(left) < Number(right);
          break;
        case '<=':
          passed = Number(left) <= Number(right);
          break;
      }
      const [truthyPart, falsyPart = ''] = inner.split('{{else}}');
      return renderTemplateBlock(passed ? truthyPart : falsyPart, context);
    }
  );

  // 3. Handle {{#if key}}...{{else}}...{{/if}}
  const ifRegex = /\{\{#if\s+([a-zA-Z0-9_.]+)\}\}([\s\S]*?)\{\{\/if\}\}/g;
  output = output.replace(ifRegex, (_match, key: string, inner: string) => {
    const val = resolvePath(context, key);
    const [truthyPart, falsyPart = ''] = inner.split('{{else}}');
    return renderTemplateBlock(isTruthy(val) ? truthyPart : falsyPart, context);
  });

  // 4. Handle {{#unless key}}...{{/unless}}
  const unlessRegex = /\{\{#unless\s+([a-zA-Z0-9_.]+)\}\}([\s\S]*?)\{\{\/unless\}\}/g;
  output = output.replace(unlessRegex, (_match, key: string, inner: string) => {
    const val = resolvePath(context, key);
    return !isTruthy(val) ? renderTemplateBlock(inner, context) : '';
  });

  // 5. Built-in Lazy Blocks / BlockCraft helpers
  // {{truncate field 120}}
  output = output.replace(/\{\{truncate\s+([a-zA-Z0-9_.]+)\s+(\d+)\}\}/g, (_m, key: string, maxStr: string) => {
    const val = String(resolvePath(context, key) ?? '');
    const max = Number(maxStr);
    if (val.length <= max) return escapeHtml(val);
    return escapeHtml(val.slice(0, Math.max(0, max - 1)).trimEnd() + '…');
  });

  // {{math a "+" b}}
  output = output.replace(
    /\{\{math\s+([^\s}]+)\s+["']?(\+|-|\*|\/)["']?\s+([^\s}]+)\}\}/g,
    (_m, aRaw: string, op: string, bRaw: string) => {
      const a = Number(parseLiteralOrPath(aRaw, context) ?? 0);
      const b = Number(parseLiteralOrPath(bRaw, context) ?? 0);
      if (op === '+') return String(a + b);
      if (op === '-') return String(a - b);
      if (op === '*') return String(a * b);
      if (op === '/') return b !== 0 ? String(Math.round((a / b) * 100) / 100) : '0';
      return '0';
    }
  );

  // {{date_i18n "format" field}}
  output = output.replace(
    /\{\{date_i18n\s+["']([^"']+)["']\s+([a-zA-Z0-9_.]+)\}\}/g,
    (_m, _fmt: string, key: string) => {
      const val = String(resolvePath(context, key) ?? '2026-12-21');
      const d = new Date(val);
      if (Number.isNaN(d.getTime())) return escapeHtml(val);
      return escapeHtml(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }));
    }
  );

  // {{post_meta key="..."}}
  output = output.replace(/\{\{post_meta\s+key=["']([^"']+)["']\}\}/g, (_m, metaKey: string) => {
    const val = resolvePath(context, metaKey);
    return escapeHtml(val ?? `[meta:${metaKey}]`);
  });

  // 6. Triple mustache raw HTML {{{field}}}
  output = output.replace(/\{\{\{\s*([a-zA-Z0-9_.@]+)\s*\}\}\}/g, (_m, key: string) => {
    const val = resolvePath(context, key);
    return String(val ?? '');
  });

  // 7. Standard escaped interpolation {{field}}
  output = output.replace(/\{\{\s*([a-zA-Z0-9_.@]+)\s*\}\}/g, (_m, key: string) => {
    const val = resolvePath(context, key);
    if (val === undefined) {
      if (key === 'post_title') return 'Sample WordPress 7.2 Post';
      if (key === 'post_date') return 'Dec 21, 2026';
      if (key === 'author_name') return 'Editorial Team';
      return '';
    }
    return escapeHtml(val);
  });

  return output;
}

export function renderHandlebarsPreview(
  template: string,
  values: Record<string, unknown>
): HandlebarsRenderResult {
  try {
    // Check balanced block tags for actionable errors
    const openEach = (template.match(/\{\{#each\b/g) || []).length;
    const closeEach = (template.match(/\{\{\/each\}\}/g) || []).length;
    if (openEach !== closeEach) {
      return {
        html: '',
        error: `Template mismatch: found ${openEach} {{#each}} opening tag(s) and ${closeEach} {{/each}} closing tag(s).`,
      };
    }
    const openIf = (template.match(/\{\{#if\b/g) || []).length;
    const closeIf = (template.match(/\{\{\/if\}\}/g) || []).length;
    if (openIf !== closeIf) {
      return {
        html: '',
        error: `Template mismatch: found ${openIf} {{#if}} opening tag(s) and ${closeIf} {{/if}} closing tag(s).`,
      };
    }
    const openCompare = (template.match(/\{\{#compare\b/g) || []).length;
    const closeCompare = (template.match(/\{\{\/compare\}\}/g) || []).length;
    if (openCompare !== closeCompare) {
      return {
        html: '',
        error: `Template mismatch: found ${openCompare} {{#compare}} tag(s) and ${closeCompare} {{/compare}} closing tag(s).`,
      };
    }

    const html = renderTemplateBlock(template, values);
    return { html, error: null };
  } catch (err) {
    return {
      html: '',
      error: err instanceof Error ? err.message : 'Unable to parse Handlebars template.',
    };
  }
}
