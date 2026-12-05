import sanitizeHtml from 'sanitize-html';

export interface TooltipTriggerProps {
  'aria-describedby': string | undefined;
  'aria-expanded': boolean;
  disabled: boolean;
  onpointerenter: () => void;
  onpointerleave: () => void;
  onfocus: () => void;
  onblur: (event: FocusEvent) => void;
  onclick: () => void;
  onkeydown: (event: KeyboardEvent) => void;
}

/** Tooltip prose supports formatting and links without scripts or inline handlers. */
export function sanitizeTooltipHtml(content: string): string {
  return sanitizeHtml(content, {
    allowedTags: ['p', 'br', 'strong', 'em', 'b', 'i', 'u', 's', 'small', 'mark', 'code', 'pre',
      'blockquote', 'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'span', 'div', 'a', 'h3', 'h4',
      'table', 'thead', 'tbody', 'tr', 'th', 'td'],
    allowedAttributes: { a: ['href', 'title'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowProtocolRelative: false,
  });
}
