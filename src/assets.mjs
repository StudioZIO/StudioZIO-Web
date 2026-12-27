import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC_ROOT = dirname(fileURLToPath(import.meta.url));

export function contentHash(content) {
  return createHash('sha256').update(content).digest('hex').slice(0, 10);
}

export function sriIntegrity(content) {
  return `sha384-${createHash('sha384').update(content).digest('base64')}`;
}

/* Zero-dependency CSS minifier. Preserves quoted strings, url(...) payloads,
   and arithmetic spacing around + - * / (required for calc() and selectors
   like `li + li`), while removing comments and redundant whitespace. */
export function minifyCss(source) {
  let out = '';
  const n = source.length;
  let i = 0;

  while (i < n) {
    const ch = source[i];
    const next = source[i + 1];

    // Block comment
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }

    // Quoted string
    if (ch === '"' || ch === "'") {
      const quote = ch;
      out += ch;
      i += 1;
      while (i < n) {
        const c = source[i];
        out += c;
        i += 1;
        if (c === '\\' && i < n) {
          out += source[i];
          i += 1;
        } else if (c === quote) {
          break;
        }
      }
      continue;
    }

    // url(...) without quotes — keep inner URI intact
    if ((ch === 'u' || ch === 'U') && /^url\(/i.test(source.slice(i, i + 4))) {
      out += 'url(';
      i += 4;
      while (i < n && /\s/.test(source[i])) i += 1;
      if (source[i] === '"' || source[i] === "'") {
        continue;
      }
      let inner = '';
      while (i < n && source[i] !== ')') {
        inner += source[i];
        i += 1;
      }
      out += inner.trim();
      if (i < n && source[i] === ')') {
        out += ')';
        i += 1;
      }
      continue;
    }

    // Collapse whitespace runs to a single space
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f') {
      while (i < n && (source[i] === ' ' || source[i] === '\t' || source[i] === '\n' || source[i] === '\r' || source[i] === '\f')) {
        i += 1;
      }
      if (out.length > 0 && out[out.length - 1] !== ' ') out += ' ';
      continue;
    }

    out += ch;
    i += 1;
  }

  // Strip safe spaces around structural tokens (never touching spaces inside strings)
  let compact = '';
  const m = out.length;
  for (let j = 0; j < m; j += 1) {
    const ch = out[j];
    if (ch === '"' || ch === "'") {
      const quote = ch;
      compact += ch;
      j += 1;
      while (j < m) {
        const c = out[j];
        compact += c;
        if (c === '\\' && j + 1 < m) {
          j += 1;
          compact += out[j];
        } else if (c === quote) {
          break;
        }
        j += 1;
      }
      continue;
    }

    if (ch === ' ') {
      const prev = compact[compact.length - 1] || '';
      const next = out[j + 1] || '';
      if (
        prev === '{' || prev === '}' || prev === ';' || prev === ',' || prev === ':' || prev === '>' || prev === '~' || prev === '('
        || next === '{' || next === '}' || next === ';' || next === ',' || next === '>' || next === '~' || next === ')'
      ) {
        continue;
      }
    }

    if (ch === ';' && out[j + 1] === '}') continue;
    if (ch === ';' && out[j + 1] === ' ' && out[j + 2] === '}') continue;

    compact += ch;
  }

  return compact.trim();
}

const REGEX_PREV_KEYWORDS = new Set([
  'return', 'case', 'throw', 'in', 'instanceof', 'typeof', 'void',
  'delete', 'of', 'else', 'do', 'yield', 'await', 'new'
]);
const REGEX_PREV_CHARS = new Set('([,{;:?= !&|^~+-*%<>');

/* Zero-dependency JS comment & whitespace minifier. Uses a lexer state machine
   that respects strings, nested template literals, and regex literals, while
   preserving line breaks between statements so ASI semantics never change. */
export function minifyJs(source) {
  let out = '';
  const n = source.length;
  let i = 0;
  let lastWord = '';
  let lastSig = '';
  const templateBraceStack = [];

  const isIdentStart = (c) => /[A-Za-z_$]/.test(c);
  const isIdentPart = (c) => /[A-Za-z0-9_$]/.test(c);

  const canStartRegex = () => {
    if (!lastSig) return true;
    if (REGEX_PREV_KEYWORDS.has(lastWord)) return true;
    return REGEX_PREV_CHARS.has(lastSig);
  };

  const scanString = (quote) => {
    let s = quote;
    i += 1;
    while (i < n) {
      const c = source[i];
      s += c;
      i += 1;
      if (c === '\\' && i < n) {
        s += source[i];
        i += 1;
      } else if (c === quote) {
        break;
      }
    }
    return s;
  };

  const scanTemplateChunk = () => {
    let s = '';
    while (i < n) {
      const c = source[i];
      if (c === '\\' && i + 1 < n) {
        s += c + source[i + 1];
        i += 2;
        continue;
      }
      if (c === '`') {
        s += '`';
        i += 1;
        lastSig = '`';
        lastWord = '';
        return s;
      }
      if (c === '$' && source[i + 1] === '{') {
        s += '${';
        i += 2;
        templateBraceStack.push(0);
        lastSig = '{';
        lastWord = '';
        return s;
      }
      s += c;
      i += 1;
    }
    return s;
  };

  while (i < n) {
    const ch = source[i];
    const next = source[i + 1];

    // Single-line comment
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < n && source[i] !== '\n' && source[i] !== '\r') i += 1;
      continue;
    }

    // Block comment
    if (ch === '/' && next === '*') {
      let hadNewline = false;
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n' || source[i] === '\r') hadNewline = true;
        i += 1;
      }
      i += 2;
      out += hadNewline ? '\n' : ' ';
      continue;
    }

    // Regex literal
    if (ch === '/' && canStartRegex()) {
      let reg = '/';
      i += 1;
      let inClass = false;
      while (i < n) {
        const c = source[i];
        reg += c;
        i += 1;
        if (c === '\\' && i < n) {
          reg += source[i];
          i += 1;
          continue;
        }
        if (c === '[') inClass = true;
        else if (c === ']') inClass = false;
        else if (c === '/' && !inClass) break;
      }
      while (i < n && /[a-z]/i.test(source[i])) {
        reg += source[i];
        i += 1;
      }
      out += reg;
      lastSig = '/';
      lastWord = '';
      continue;
    }

    // Strings
    if (ch === '"' || ch === "'") {
      out += scanString(ch);
      lastSig = ch;
      lastWord = '';
      continue;
    }

    // Template literal start
    if (ch === '`') {
      i += 1;
      out += '`' + scanTemplateChunk();
      continue;
    }

    // Track brace nesting inside template `${...}`
    if (templateBraceStack.length > 0) {
      if (ch === '{') {
        templateBraceStack[templateBraceStack.length - 1] += 1;
      } else if (ch === '}') {
        const depth = templateBraceStack[templateBraceStack.length - 1];
        if (depth === 0) {
          templateBraceStack.pop();
          i += 1;
          out += '}' + scanTemplateChunk();
          continue;
        }
        templateBraceStack[templateBraceStack.length - 1] = depth - 1;
      }
    }

    // Identifier / keyword
    if (isIdentStart(ch)) {
      let word = ch;
      i += 1;
      while (i < n && isIdentPart(source[i])) {
        word += source[i];
        i += 1;
      }
      out += word;
      lastWord = word;
      lastSig = word[word.length - 1];
      continue;
    }

    // Numbers
    if (ch >= '0' && ch <= '9') {
      let num = ch;
      i += 1;
      while (i < n && /[0-9a-fA-FxXoObB._eE]/.test(source[i])) {
        num += source[i];
        i += 1;
      }
      out += num;
      lastWord = '';
      lastSig = '0';
      continue;
    }

    // Horizontal whitespace — collapse runs to one space
    if (ch === ' ' || ch === '\t') {
      while (i < n && (source[i] === ' ' || source[i] === '\t')) i += 1;
      const prev = out[out.length - 1];
      if (prev && prev !== '\n' && prev !== ' ') out += ' ';
      continue;
    }

    // Line breaks — keep single newline, strip blank lines & trailing spaces
    if (ch === '\n' || ch === '\r') {
      while (i < n && (source[i] === '\n' || source[i] === '\r' || source[i] === ' ' || source[i] === '\t')) {
        i += 1;
      }
      out = out.replace(/[ \t]+$/, '');
      if (out.length > 0 && out[out.length - 1] !== '\n') out += '\n';
      continue;
    }

    // ++ and -- are postfix/prefix operators, never followed directly by a regex literal on postfix
    if ((ch === '+' && next === '+') || (ch === '-' && next === '-')) {
      out += ch + next;
      lastWord = '';
      lastSig = ch + next;
      i += 2;
      continue;
    }

    // Punctuator
    out += ch;
    lastWord = '';
    lastSig = ch;
    i += 1;
  }

  return out.trim() + '\n';
}

const BLOCK_TAGS = new Set([
  'html', 'head', 'body', 'meta', 'link', 'title', 'script', 'noscript',
  'header', 'nav', 'main', 'footer', 'section', 'article', 'aside', 'div',
  'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'figure', 'figcaption', 'form',
  'fieldset', 'legend', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'caption', 'details', 'summary', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'p', 'audio', 'source', 'svg', 'defs', 'g', 'path', 'circle', 'rect',
  'line', 'polyline', 'use', 'pattern', 'lineargradient', 'radialgradient',
  'stop', 'text', 'br', 'hr', 'img', 'input', 'select', 'option', 'button',
  'label', 'textarea'
]);

/* Zero-dependency HTML minifier. Removes comments and collapses multi-line
   indentation around structural tags while leaving <script>, <style>, <pre>,
   <code>, and <textarea> blocks verbatim and preserving inline text spacing. */
export function minifyHtml(html) {
  const preserved = [];
  const placeholder = (index) => `\u0000KEEP_${index}\u0000`;

  let body = html.replace(
    /<(script|style|pre|code|textarea)\b[^>]*>[\s\S]*?<\/\1>/gi,
    (match) => {
      const idx = preserved.length;
      preserved.push(match);
      return placeholder(idx);
    }
  );

  // Strip HTML comments (none are IE conditional comments)
  body = body.replace(/<!--[\s\S]*?-->/g, '');

  // Collapse newline + indentation gaps between adjacent tags
  body = body.replace(
    /(<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>)[ \t]*\r?\n[ \t]*(<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>)/g,
    (match, left, leftTag, right, rightTag) => {
      if (BLOCK_TAGS.has(leftTag.toLowerCase()) || BLOCK_TAGS.has(rightTag.toLowerCase())) {
        return `${left}${right}`;
      }
      return `${left} ${right}`;
    }
  );

  // Repeat once for consecutive triplets (e.g. </div>\n</div>\n</div>)
  body = body.replace(
    /(<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>)[ \t]*\r?\n[ \t]*(<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>)/g,
    (match, left, leftTag, right, rightTag) => {
      if (BLOCK_TAGS.has(leftTag.toLowerCase()) || BLOCK_TAGS.has(rightTag.toLowerCase())) {
        return `${left}${right}`;
      }
      return `${left} ${right}`;
    }
  );

  // Collapse multi-line indentation inside opening tags' attributes and prose wraps
  body = body.replace(/[ \t]*\r?\n[ \t]*/g, ' ');
  body = body.replace(/>\s+(<\/?(?:html|head|body|header|nav|main|footer|section|article|div|ul|ol|li|dl|figure|form|table|thead|tbody|tr|svg|defs|g)\b)/gi, '>$1');
  body = body.replace(/(<\/(?:html|head|body|header|nav|main|footer|section|article|div|ul|ol|li|dl|figure|form|table|thead|tbody|tr|svg|defs|g)>)\s+</gi, '$1<');

  body = body.replace(/\u0000KEEP_(\d+)\u0000/g, (_, idx) => preserved[Number(idx)]);
  return body.trim() + '\n';
}

/* ---- Build-time fingerprinted CSS & JS asset registry ------------------- */

const CSS_BUNDLES = Object.freeze({
  styles: ['styles.css'],
  'catalog-icons': ['chroma-lens.css', 'novyra-icon.css', 'veyra-icon.css'],
  novyra: ['novyra-icon.css', 'novyra.css'],
  sonavyr: ['sonavyr.css'],
  veyra: ['veyra.css']
});

const JS_FILES = Object.freeze([
  'gtag.js',
  'consent.js',
  'events.js',
  'header-search.js',
  'prefetch.js',
  'contact.js',
  'early-access.js',
  'ab.js',
  'rack.js',
  'counter.js',
  'meters.js',
  'search.js',
  'os-figure.js',
  'tp-figure.js',
  'latency-figure.js',
  'delay-lines-figure.js',
  'architecture-figure.js',
  'loop-figure.js',
  'sonavyr-measurement.js',
  'sonavyr-demo.js',
  'sonavyr-video.js',
  'chroma-lens.js',
  'novyra-icon.js',
  'veyra-icon.js',
  'veyra-skins.js'
]);

const builtCss = new Map();
for (const [name, files] of Object.entries(CSS_BUNDLES)) {
  const combined = files
    .map((file) => readFileSync(resolve(SRC_ROOT, file), 'utf8'))
    .join('\n');
  const content = minifyCss(combined);
  const file = `${name}-${contentHash(content)}.css`;
  builtCss.set(name, { file, url: `/assets/${file}`, integrity: sriIntegrity(content), content });
}

const builtJs = new Map();
for (const name of JS_FILES) {
  let raw = readFileSync(resolve(SRC_ROOT, name), 'utf8');
  if (name === 'sonavyr-demo.js') {
    const dep = builtJs.get('sonavyr-measurement.js');
    raw = raw.replace('./sonavyr-measurement.js', `./${dep.file}`);
  }
  const content = minifyJs(raw);
  const stem = name.slice(0, -3);
  const file = `${stem}-${contentHash(content)}.js`;
  builtJs.set(name, { file, url: `/assets/${file}`, integrity: sriIntegrity(content), content });
}

export function cssBundle(name) {
  const entry = builtCss.get(name);
  if (!entry) throw new Error(`Unknown CSS bundle: ${name}`);
  return entry;
}

export function jsAsset(name) {
  const entry = builtJs.get(name);
  if (!entry) throw new Error(`Unknown JS asset: ${name}`);
  return entry;
}

export function buildSearchScript(indexUrl) {
  const raw = readFileSync(resolve(SRC_ROOT, 'search.js'), 'utf8')
    .replace("'/assets/search-index.json'", `'${indexUrl}'`);
  const content = minifyJs(raw);
  const file = `search-${contentHash(content)}.js`;
  return { file, url: `/assets/${file}`, integrity: sriIntegrity(content), content };
}

export function allCssBundles() {
  return [...builtCss.values()];
}

export function allJsAssets() {
  return [...builtJs.entries()];
}
