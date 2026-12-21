import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";

class UiTestTranslocoLoader implements TranslocoLoader {
  readonly #translations: Record<string, Translation> = {
    "pt-BR": {
      ui: {
        clear: "Limpar",
        close: "Fechar",
        today: "Hoje",
        apply: "Aplicar",
        selectOption: "Selecione uma opção",
        selectOptions: "Selecionar itens",
        searchOptions: "Buscar opções...",
        noOptions: "Nenhuma opção encontrada.",
        createOption: 'Criar "{{value}}"',
        removeItem: "Remover {{label}}",
        showPassword: "Mostrar senha",
        hidePassword: "Ocultar senha",
        passwordStrength: {
          label: "Força da senha",
          weak: "Fraca",
          fair: "Regular",
          good: "Boa",
          strong: "Forte",
        },
        date: {
          placeholder: "dd/mm/aaaa",
          openCalendar: "Abrir calendário",
          previousMonth: "Mês anterior",
          nextMonth: "Próximo mês",
          previousYear: "Ano anterior",
          nextYear: "Próximo ano",
          selectStart: "Data inicial",
          selectEnd: "Data final",
          rangePlaceholder: "Selecionar período",
          invalidRange: "A data inicial não pode ser posterior à data final.",
        },
      },
    },
    "en-US": {
      ui: {
        clear: "Clear",
        close: "Close",
        today: "Today",
        apply: "Apply",
        selectOption: "Select an option",
        selectOptions: "Select items",
        searchOptions: "Search options...",
        noOptions: "No options found.",
        createOption: 'Create "{{value}}"',
        removeItem: "Remove {{label}}",
        showPassword: "Show password",
        hidePassword: "Hide password",
        passwordStrength: {
          label: "Password strength",
          weak: "Weak",
          fair: "Fair",
          good: "Good",
          strong: "Strong",
        },
        date: {
          placeholder: "mm/dd/yyyy",
          openCalendar: "Open calendar",
          previousMonth: "Previous month",
          nextMonth: "Next month",
          previousYear: "Previous year",
          nextYear: "Next year",
          selectStart: "Start date",
          selectEnd: "End date",
          rangePlaceholder: "Select date range",
          invalidRange: "Start date cannot be after end date.",
        },
      },
    },
  };

  getTranslation(lang: string): Observable<Translation> {
    return of(this.#translations[lang] ?? {});
  }
}

export function provideUiTestTransloco(defaultLang = DEFAULT_LANGUAGE) {
  return provideTransloco({
    config: {
      availableLangs: [...SUPPORTED_LANGUAGES],
      defaultLang,
      reRenderOnLangChange: true,
    },
    loader: UiTestTranslocoLoader,
  });
}
