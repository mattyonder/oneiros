import { SupportedLanguage } from "../../i18n/supported-language.type";

export interface IAuthUserDto {
  id: string;
  name: string;
  email: string;
  preferredLanguage: SupportedLanguage;
}

export interface IAuthResponseDto {
  token: string;
  tokenType: string;
  expiresIn: number;
  user: IAuthUserDto;
}

export interface ILoginRequestDto {
  email: string;
  password: string;
}

export interface IRegisterRequestDto {
  name: string;
  email: string;
  password: string;
  preferredLanguage: SupportedLanguage;
}
