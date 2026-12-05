/** Keep displayed filter values within 50 characters, including the ellipsis. */
export function truncateFilterValue(value: string): string {
  const characters = Array.from(value);
  return characters.length > 50 ? `${characters.slice(0, 49).join("")}…` : value;
}
