import { getContext, setContext } from 'svelte';

interface AuthFormHost {
  readonly action: string;
  readonly pending: boolean;
  readonly error: string;
  readonly fields: Record<string, string>;
  enhance(form: HTMLFormElement): { destroy(): void };
}
const key = Symbol('auth-form-host');
export const provideAuthFormHost = (host: AuthFormHost) => setContext(key, host);
export const useAuthFormHost = () => getContext<AuthFormHost | undefined>(key);
