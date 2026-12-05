export type MessageTone = 'info' | 'success' | 'warning' | 'error';
export type HeaderMessage = {
  id: string;
  title?: string;
  message: string;
  tone?: MessageTone;
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
};
