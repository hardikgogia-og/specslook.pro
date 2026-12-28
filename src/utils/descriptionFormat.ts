const BLOCK_OR_FORMAT_TAG_RE = /<(p|br|ul|ol|li|strong|b|em|i|u|h[1-6]|div)\b/i;

export function escapeHtmlText(text: string): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function decodeBasicEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

/**
 * Converts plain or newline/bullet-formatted text into clean, structured HTML
 * preserving paragraphs, single line breaks, bullet lists, and numbered lists.
 */
export function plainTextToFormattedHtml(plainText: string): string {
  const normalized = String(plainText ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

  if (!normalized) return '';

  const lines = normalized.split('\n');
  const blocks: string[] = [];
  let listType: 'ul' | 'ol' | null = null;
  let listItems: string[] = [];
  let paraLines: string[] = [];

  const flushParagraph = () => {
    if (paraLines.length > 0) {
      blocks.push(`<p>${paraLines.map((l) => escapeHtmlText(l)).join('<br />')}</p>`);
      paraLines = [];
    }
  };

  const flushList = () => {
    if (listType && listItems.length > 0) {
      const itemsHtml = listItems.map((item) => `<li>${escapeHtmlText(item)}</li>`).join('');
      blocks.push(`<${listType}>${itemsHtml}</${listType}>`);
    }
    listType = null;
    listItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    const bulletMatch = trimmed.match(/^(?:[•●▪◦‣–—*-])\s+(.+)$/);
    const orderedMatch = trimmed.match(/^\d{1,3}[.)]\s+(.+)$/);

    if (bulletMatch) {
      flushParagraph();
      if (listType === 'ol') flushList();
      listType = 'ul';
      listItems.push(bulletMatch[1].trim());
    } else if (orderedMatch) {
      flushParagraph();
      if (listType === 'ul') flushList();
      listType = 'ol';
      listItems.push(orderedMatch[1].trim());
    } else {
      flushList();
      paraLines.push(trimmed);
    }
  }

  flushParagraph();
  flushList();

  return blocks.join('');
}

const DANGEROUS_WITH_BODY_RE = /<(script|style|iframe|object|embed|svg|noscript|template|head|meta|link)\b[^>]*>[\s\S]*?<\/\1>/gi;
const SELF_CLOSING_DANGEROUS_RE = /<(script|style|iframe|object|embed|svg|meta|link|base)\b[^>]*\/?>/gi;

function sanitizeViaRegexFallback(html: string): string {
  const withoutDangerous = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(DANGEROUS_WITH_BODY_RE, '')
    .replace(SELF_CLOSING_DANGEROUS_RE, '');

  const ALLOWED_TAGS = new Set([
    'p',
    'br',
    'b',
    'strong',
    'i',
    'em',
    'u',
    'ul',
    'ol',
    'li',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'div',
  ]);

  return withoutDangerous
    .replace(/<\/?([a-zA-Z0-9-]+)(?:\s+[^>]*)?>/g, (full, rawTag: string) => {
      const tag = rawTag.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) {
        return '';
      }
      const isClosing = full.startsWith('</');
      if (tag === 'br') return isClosing ? '' : '<br />';
      if (tag === 'b') return isClosing ? '</strong>' : '<strong>';
      if (tag === 'i') return isClosing ? '</em>' : '<em>';
      if (/^h[1-6]$/.test(tag)) return isClosing ? '</h4>' : '<h4>';
      if (tag === 'div') return isClosing ? '</p>' : '<p>';
      return isClosing ? `</${tag}>` : `<${tag}>`;
    })
    .replace(/<p>\s*<\/p>/gi, '')
    .trim();
}

function serializeCleanDomNode(node: Node): string {
  if (node.nodeType === 3) {
    return escapeHtmlText(node.textContent || '');
  }
  if (node.nodeType !== 1) {
    return '';
  }

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  // Drop dangerous or non-content tags completely
  if (
    ['script', 'style', 'iframe', 'object', 'embed', 'svg', 'noscript', 'template', 'head', 'meta', 'link', 'img'].includes(
      tag
    )
  ) {
    return '';
  }

  if (tag === 'br') {
    return '<br />';
  }

  const innerHtml = Array.from(el.childNodes).map(serializeCleanDomNode).join('');

  // Translate inline styles commonly emitted by Google Docs / Word into semantic tags
  const styleAttr = (el.getAttribute('style') || '').toLowerCase();
  const isBoldStyle = /font-weight\s*:\s*(bold|bolder|[6-9]00)/.test(styleAttr);
  const isItalicStyle = /font-style\s*:\s*italic/.test(styleAttr);
  const isUnderlineStyle = /text-decoration[^;]*underline/.test(styleAttr);

  const wrapInlineStyles = (content: string): string => {
    let out = content;
    if (isUnderlineStyle && tag !== 'u') out = `<u>${out}</u>`;
    if (isItalicStyle && tag !== 'i' && tag !== 'em') out = `<em>${out}</em>`;
    if (isBoldStyle && tag !== 'b' && tag !== 'strong' && !/^h[1-6]$/.test(tag)) {
      out = `<strong>${out}</strong>`;
    }
    return out;
  };

  if (tag === 'b' || tag === 'strong') {
    return innerHtml.trim() || innerHtml === '&nbsp;' ? `<strong>${innerHtml}</strong>` : '';
  }
  if (tag === 'i' || tag === 'em') {
    return innerHtml.trim() ? `<em>${innerHtml}</em>` : '';
  }
  if (tag === 'u') {
    return innerHtml.trim() ? `<u>${innerHtml}</u>` : '';
  }
  if (/^h[1-6]$/.test(tag)) {
    return innerHtml.trim() ? `<h4>${innerHtml}</h4>` : '';
  }
  if (tag === 'ul' || tag === 'ol') {
    return innerHtml.trim() ? `<${tag}>${innerHtml}</${tag}>` : '';
  }
  if (tag === 'li') {
    return `<li>${wrapInlineStyles(innerHtml)}</li>`;
  }
  if (tag === 'p' || tag === 'div' || tag === 'section' || tag === 'article' || tag === 'blockquote') {
    const wrapped = wrapInlineStyles(innerHtml);
    if (!wrapped.trim() && !wrapped.includes('<br')) {
      return '';
    }
    // Avoid double-wrapping nested block elements inside <p>
    if (/^<(p|ul|ol|h4)\b/i.test(wrapped.trim())) {
      return wrapped;
    }
    return `<p>${wrapped}</p>`;
  }

  return wrapInlineStyles(innerHtml);
}

/**
 * Sanitizes pasted or stored HTML into clean, attribute-free semantic HTML.
 * Preserves bold, italic, underline, headings, bullet/numbered lists, paragraphs, and line breaks.
 */
export function sanitizeRichDescriptionHtml(inputHtml: string): string {
  const raw = String(inputHtml ?? '').trim();
  if (!raw) return '';

  if (typeof window !== 'undefined' && typeof DOMParser !== 'undefined') {
    try {
      const cleanedPre = raw
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(DANGEROUS_WITH_BODY_RE, '');
      const parser = new DOMParser();
      const doc = parser.parseFromString(`<div>${cleanedPre}</div>`, 'text/html');
      const root = doc.body.firstElementChild;
      if (root) {
        const result = Array.from(root.childNodes).map(serializeCleanDomNode).join('').trim();
        if (result) return result;
      }
    } catch {
      // Fallback below
    }
  }

  return sanitizeViaRegexFallback(raw);
}

/**
 * Converts either already-formatted HTML or raw multi-line plain text into safe structured HTML.
 */
export function formatDescriptionToSafeHtml(raw: string): string {
  const text = String(raw ?? '').trim();
  if (!text) return '';

  if (BLOCK_OR_FORMAT_TAG_RE.test(text)) {
    return sanitizeRichDescriptionHtml(text);
  }
  return plainTextToFormattedHtml(text);
}

/**
 * Strips formatting tags cleanly into readable plain text for SEO meta tags,
 * Google Merchant XML feeds, JSON-LD, search indexing, and empty-input validation.
 */
export function plainTextFromDescription(raw: string): string {
  const text = String(raw ?? '').trim();
  if (!text) return '';

  const withSpacing = text
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|ul|ol)>/gi, ' ')
    .replace(/<[^>]+>/g, '');

  return decodeBasicEntities(withSpacing).replace(/\s+/g, ' ').trim();
}
