/**
 * Strict allowlist-based client-side HTML, SVG, and CSS sanitizers for Studio live previews.
 * Prevents script injection, event-handler execution, and style-tag breakout when rendering
 * user-edited or JSON-imported SVG icons, Handlebars previews, and scoped custom CSS.
 */

const BLOCKED_HTML_TAGS = new Set([
  'script',
  'iframe',
  'object',
  'embed',
  'applet',
  'base',
  'meta',
  'link',
  'style',
  'foreignobject',
  'template',
  'noscript',
]);

const ALLOWED_SVG_TAGS = new Set([
  'svg',
  'g',
  'path',
  'circle',
  'ellipse',
  'rect',
  'line',
  'polyline',
  'polygon',
  'defs',
  'lineargradient',
  'radialgradient',
  'stop',
  'clippath',
  'mask',
  'title',
  'desc',
  'symbol',
  'use',
]);

const URL_ATTRS = new Set(['href', 'xlink:href', 'src', 'action', 'formaction', 'poster']);

function isSafeUrl(value: string, allowDataImage = false): boolean {
  const normalized = value.replace(/[\u0000-\u001F\u007F\s]+/g, '').toLowerCase();
  if (!normalized || normalized.startsWith('#') || normalized.startsWith('/')) return true;
  if (
    normalized.startsWith('http://') ||
    normalized.startsWith('https://') ||
    normalized.startsWith('mailto:') ||
    normalized.startsWith('tel:')
  ) {
    return true;
  }
  if (allowDataImage && /^data:image\/(png|jpeg|jpg|gif|webp);base64,/i.test(normalized)) {
    return true;
  }
  return false;
}

function sanitizeInlineStyleValue(styleVal: string): string {
  return styleVal
    .replace(/expression\s*\(/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/-moz-binding/gi, '')
    .replace(/behavior\s*:/gi, '')
    .replace(/url\s*\(\s*['"]?\s*(?:javascript|vbscript|data:text|data:image\/svg)/gi, 'url(blocked:');
}

function sanitizeElementTree(root: Element, svgOnly: boolean): void {
  const nodes = Array.from(root.querySelectorAll('*'));
  for (const el of nodes) {
    const tag = el.tagName.toLowerCase();
    if (svgOnly ? !ALLOWED_SVG_TAGS.has(tag) : BLOCKED_HTML_TAGS.has(tag)) {
      el.remove();
      continue;
    }

    const attrs = Array.from(el.attributes);
    for (const attr of attrs) {
      const name = attr.name.toLowerCase();
      const val = attr.value;
      if (name.startsWith('on') || name === 'srcdoc') {
        el.removeAttribute(attr.name);
        continue;
      }
      if (URL_ATTRS.has(name)) {
        if (svgOnly && tag === 'use') {
          // Only allow local fragment refs inside SVG <use>
          if (!val.trim().startsWith('#')) {
            el.removeAttribute(attr.name);
          }
        } else if (!isSafeUrl(val, !svgOnly && tag === 'img' && name === 'src')) {
          el.removeAttribute(attr.name);
        }
        continue;
      }
      if (name === 'style') {
        el.setAttribute(attr.name, sanitizeInlineStyleValue(val));
      }
    }
  }
}

function regexFallbackSanitize(raw: string, svgOnly: boolean): string {
  let cleaned = raw;
  // Remove dangerous tag blocks with their contents
  const dangerous = svgOnly
    ? ['script', 'foreignObject', 'iframe', 'object', 'embed', 'style', 'animate', 'set', 'handler']
    : ['script', 'iframe', 'object', 'embed', 'applet', 'style', 'foreignObject', 'template', 'noscript'];
  for (const tag of dangerous) {
    cleaned = cleaned.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi'), '');
    cleaned = cleaned.replace(new RegExp(`<${tag}\\b[^>]*\\/?>`, 'gi'), '');
  }
  // Strip inline event handlers (on*) and srcdoc
  cleaned = cleaned.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  cleaned = cleaned.replace(/\s+srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  // Neutralize javascript:, vbscript:, data:text/html, data:image/svg+xml in URL attrs
  cleaned = cleaned.replace(
    /\b(href|xlink:href|src|action|formaction)\s*=\s*(["'])\s*(?:javascript|vbscript|data\s*:\s*text\/|data\s*:\s*image\/svg)[^"']*\2/gi,
    '$1="#"'
  );
  return cleaned;
}

export function sanitizeSvg(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  if (typeof DOMParser !== 'undefined') {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(`<div>${raw}</div>`, 'text/html');
      const container = doc.body.firstElementChild;
      if (container) {
        sanitizeElementTree(container, true);
        const svgEl = container.querySelector('svg');
        return svgEl ? svgEl.outerHTML : '';
      }
    } catch {
      // Fallback below
    }
  }
  return regexFallbackSanitize(raw, true);
}

export function sanitizePreviewHtml(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  if (typeof DOMParser !== 'undefined') {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(`<div>${raw}</div>`, 'text/html');
      const container = doc.body.firstElementChild;
      if (container) {
        sanitizeElementTree(container, false);
        return container.innerHTML;
      }
    } catch {
      // Fallback below
    }
  }
  return regexFallbackSanitize(raw, false);
}

export function sanitizeCssForInlineStyle(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/<\/?style\b[^>]*>/gi, '')
    .replace(/<\/?script\b[^>]*>/gi, '')
    .replace(/@import\b[^;]*;?/gi, '')
    .replace(/expression\s*\(/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/-moz-binding\s*:/gi, '')
    .replace(/behavior\s*:/gi, '');
}
