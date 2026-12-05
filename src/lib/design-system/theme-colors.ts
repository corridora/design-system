/** Semantic chart colors preserve caller-specific values as their exact fallback. */
export function chartColor(color: string): string {
  const roles: Record<string, string> = {
    '#6455f5': 'accent', '#7845ff': 'accent',
    '#4f8df7': 'info', '#2673ff': 'info',
    '#24ae7a': 'success', '#32a34a': 'success',
    '#ef6573': 'danger', '#f53b48': 'danger',
  };
  const role = roles[color.toLowerCase()];
  return role ? `var(--theme-chart-${role}, ${color})` : color;
}
