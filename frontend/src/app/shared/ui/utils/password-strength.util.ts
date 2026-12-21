import { PasswordStrengthLevel } from "../models/ui-input.types";

export interface IPasswordStrengthResult {
  level: PasswordStrengthLevel;
  score: number;
}

export function evaluatePasswordStrength(password: string): IPasswordStrengthResult {
  if (!password) return { level: "weak", score: 0 };

  let points = 0;
  if (password.length >= 8) points += 1;
  if (password.length >= 12) points += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) points += 1;
  if (/\d/.test(password)) points += 1;
  if (/[^a-zA-Z0-9]/.test(password)) points += 1;

  if (points <= 1) return { level: "weak", score: 1 };
  if (points === 2) return { level: "fair", score: 2 };
  if (points <= 4) return { level: "good", score: 3 };

  return { level: "strong", score: 4 };
}
