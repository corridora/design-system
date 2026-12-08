import type { HarEntry } from '@corridora/waterfall';
import sanitizeHtml from 'sanitize-html';

/** Keep a request path, including an ellipsis, within 32 Unicode characters. */
export function requestPanelTitle(url: string): string {
  let path = url;
  try { path = new URL(url).pathname || '/'; } catch { /* Retain malformed HAR URLs as text. */ }
  const characters = Array.from(path);
  return characters.length > 32 ? `${characters.slice(0, 31).join('')}…` : path;
}

export function networkTimings(entry: HarEntry) {
  const timing = entry.timings;
  const blocked = Math.max(0, timing.blocked ?? 0);
  const queueing = Math.min(blocked, Math.max(0, timing._blocked_queueing ?? 0));
  return [
    { label: 'Blocked', value: blocked, phase: 'blocked' },
    ...(queueing > 0 ? [
      { label: 'Queueing', value: queueing, phase: 'queueing' },
      { label: 'Stalled', value: blocked - queueing, phase: 'stalled' },
    ] : []),
    { label: 'DNS lookup', value: timing.dns, phase: 'dns' },
    { label: 'TCP connect', value: timing.connect, phase: 'connect' },
    { label: 'TLS handshake', value: timing.ssl, phase: 'ssl' },
    { label: 'Send', value: timing.send, phase: 'send' },
    { label: 'Wait', value: timing.wait, phase: 'wait' },
    { label: 'Receive', value: timing.receive, phase: 'receive' },
  ].filter(row => row.value !== undefined && Number.isFinite(row.value) && row.value >= 0);
}

/** Decode HAR text without ever interpreting a body as executable content. */
export function responseBody(content: HarEntry['response']['content']): string | undefined {
  if (content.text === undefined) return undefined;
  if (content.encoding !== 'base64') return content.text;
  try {
    const bytes = Uint8Array.from(atob(content.text), character => character.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return undefined;
  }
}

/** Responses can contain hostile markup. Retain prose only, with no attributes or resources. */
export function sanitizeResponseHtml(body: string): string {
  return sanitizeHtml(body, {
    allowedTags: ['p', 'br', 'strong', 'em', 'b', 'i', 's', 'code', 'pre', 'blockquote',
      'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'span', 'div', 'h1', 'h2', 'h3', 'h4',
      'h5', 'h6', 'table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'hr'],
    allowedAttributes: {},
    allowedSchemes: [],
    nonTextTags: ['script', 'style', 'textarea', 'option', 'noscript', 'iframe', 'object', 'svg', 'math'],
  });
}

export function prettyBody(body: string): string {
  try { return JSON.stringify(JSON.parse(body), null, 2); } catch { return body; }
}
