export function calculateCompletionDate(
  totalHours: number,
  hoursPerWeek: number,
  startDate: Date = new Date()
): Date | null {
  if (!Number.isFinite(totalHours) || !Number.isFinite(hoursPerWeek) || totalHours <= 0 || hoursPerWeek <= 0) {
    return null;
  }
  const weeks = totalHours / hoursPerWeek;
  const result = new Date(startDate.getTime());
  result.setDate(result.getDate() + Math.ceil(weeks * 7));
  return result;
}

export function formatCompletionDate(
  totalHours: number,
  hoursPerWeek: number,
  startDate: Date = new Date()
): string | null {
  const date = calculateCompletionDate(totalHours, hoursPerWeek, startDate);
  return date ? date.toISOString().slice(0, 10) : null;
}
