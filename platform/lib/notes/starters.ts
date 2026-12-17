/**
 * Note starters: short phrases a customer can tap to begin their note, then add their own words.
 * They help people who aren't sure what to write. Plain, warm and not tied to any one country.
 */
export const NOTE_STARTERS = [
  "You made my day.",
  "So patient with me.",
  "Great recommendation.",
  "Lovely, friendly service.",
  "Above and beyond."
] as const;

export const DREAM_STARTER = "Good luck with your dream!";

/** Adds a starter to whatever the customer has written, keeping within the note's length limit. */
export function addStarter(current: string, starter: string, maxLength = 280) {
  const trimmed = current.trimEnd();
  if (trimmed.includes(starter)) return current;
  const next = trimmed ? `${trimmed} ${starter}` : starter;
  return next.length <= maxLength ? next : current;
}
