import { SupportedLanguage } from "../../i18n/supported-language.type";
import { ThemePreference } from "../../theme/theme.type";

export interface IUserProfileDto {
  id: string;
  name: string;
  email: string;
  preferredLanguage: SupportedLanguage;
  preferredTheme: ThemePreference;
  createdAt: string;
  updatedAt: string;
}

export interface IUpdateUserProfileRequestDto {
  name?: string;
  preferredLanguage?: SupportedLanguage;
  preferredTheme?: ThemePreference;
  currentPassword?: string;
  newPassword?: string;
}
