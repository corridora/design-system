export interface ComboboxOption {
  value: string;
  label: string;
  searchText?: string;
  group?: string;
  /** An explicit action (e.g. Unassigned), available while searching. */
  pinned?: boolean;
  disabled?: boolean;
}

export function matchesComboboxOption(option: ComboboxOption, query: string): boolean {
  return (
    Boolean(option.pinned) ||
    `${option.label} ${option.value} ${option.searchText ?? ""}`
      .toLocaleLowerCase()
      .includes(query.trim().toLocaleLowerCase())
  );
}
