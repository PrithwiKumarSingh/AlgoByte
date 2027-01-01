export function calculateFlashcardInterval(
  rating: number,
  currentInterval: number
): number {
  if (rating <= 1) return 1; // Again
  if (rating === 2) return 3; // Hard
  if (rating === 3) return currentInterval >= 7 ? 15 : 7; // Good
  return 30; // Easy
}
