/**
 * What to say to someone who has just arrived, by the clock where they are.
 *
 * @module home
 */
export function greeting(hour = new Date().getHours()): string {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 22) return "Good evening";
  // "Good night" is said when leaving.
  return "Still up?";
}
