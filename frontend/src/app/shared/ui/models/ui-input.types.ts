export type InputTextType = "text" | "email" | "search";

export type PasswordStrengthLevel = "weak" | "fair" | "good" | "strong";

export interface IDateRangeValue {
  start: string | null;
  end: string | null;
}

export interface ISelectOption<T = string> {
  value: T;
  label: string;
  description?: string;
  colorHex?: string;
  glyph?: string;
  disabled?: boolean;
}

export interface ISegmentedOption<T = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface IScaleLevel {
  value: number;
  label?: string;
}
