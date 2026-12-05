import { getContext, setContext, type ComponentProps } from 'svelte';
import type AccountMenu from './components/AccountMenu.svelte';
import type { NavigationView } from './navigation-types';

const SHELL = Symbol('application-shell');
interface ShellContext {
  readonly navigationView: NavigationView;
  readonly expanded: boolean;
  /** Signed-in account rendered by the page header. */
  readonly account?: ComponentProps<typeof AccountMenu>['account'];
  readonly persistState?: boolean;
  toggle(): void;
  setHeaderHeight(height: number): void;
}
export function provideShell(context: ShellContext): void { setContext(SHELL, context); }
export function useShell(): ShellContext | undefined { return getContext(SHELL); }
