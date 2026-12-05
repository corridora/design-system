import { getContext, setContext } from 'svelte';

type RegisterTable = () => () => void;
const TABLE_PANEL = Symbol('table-panel');

export function provideTablePanel(register: RegisterTable) {
  setContext(TABLE_PANEL, register);
}

export function useTablePanel() {
  return getContext<RegisterTable | undefined>(TABLE_PANEL);
}
