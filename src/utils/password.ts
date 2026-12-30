export const MIN_PASSWORD_LENGTH = 8;

export function isValidNewPassword(password: string): boolean {
  if (password.length < MIN_PASSWORD_LENGTH) return false;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  return hasLetter && hasNumber;
}

export function passwordStrengthHint(): string {
  return `Use at least ${MIN_PASSWORD_LENGTH} characters, including a letter and a number.`;
}
