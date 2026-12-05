export type NavigationView = string;

export interface NavigationOption {
  value: NavigationView;
  label: string;
}

export interface NavigationGroup {
  title: string;
  items: string[];
  icon?: string;
  itemIcons?: Record<string, string>;
}
