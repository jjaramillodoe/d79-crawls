export const MIN_PASSWORD_LENGTH = 10;

/** Why a new password isn't acceptable, or null if it is. Shared by the API, the form and the reset script. */
export function passwordProblem(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (password.length > 128) return 'Use at most 128 characters.';
  if (password.trim() !== password) return "Don't start or end with a space.";
  if (/^(password|1234567890|qwertyuiop)/i.test(password)) return 'Choose a less common password.';
  return null;
}
