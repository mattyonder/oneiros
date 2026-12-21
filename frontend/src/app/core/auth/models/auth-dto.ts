import { SupportedLanguage } from "../../i18n/supported-language.type";
import { ThemePreference } from "../../theme/theme.type";

export interface IAuthUserDto {
  id: string;
  name: string;
  email: string;
  preferredLanguage: SupportedLanguage;
  preferredTheme?: ThemePreference;
}

export interface IAuthResponseDto {
  token: string;
  refreshToken?: string;
  tokenType: string;
  expiresIn: number;
  refreshExpiresIn?: number;
  user: IAuthUserDto;
}

export interface ILoginRequestDto {
  email: string;
  password: string;
  deviceInfo?: string;
}

export interface IRegisterRequestDto {
  name: string;
  email: string;
  password: string;
  preferredLanguage: SupportedLanguage;
  deviceInfo?: string;
}

export interface IRefreshTokenRequestDto {
  refreshToken?: string;
  deviceInfo?: string;
}
