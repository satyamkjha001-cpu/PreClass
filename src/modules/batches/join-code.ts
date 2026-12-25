/** Shows a stored code in two groups, which is easier to read: K7M2-PQ9X */
export function formatJoinCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}
