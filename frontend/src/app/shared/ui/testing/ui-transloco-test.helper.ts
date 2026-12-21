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
      domain: {
        emotions: {
          quadrants: {
            HIGH_ENERGY_POSITIVE: { title: "Alta energia · Positiva", description: "Assombro e curiosidade." },
            HIGH_ENERGY_NEGATIVE: { title: "Alta energia · Negativa", description: "Medo e tensão." },
            LOW_ENERGY_NEGATIVE: { title: "Baixa energia · Negativa", description: "Melancolia e nostalgia." },
            LOW_ENERGY_POSITIVE: { title: "Baixa energia · Positiva", description: "Serenidade e calma." },
          },
          glyphs: {
            star: "Estrela",
            sun: "Sol",
            triangle: "Triângulo",
            diamond: "Losango",
            droplet: "Gota",
            wave: "Onda",
            circle: "Círculo",
            leaf: "Folha",
          },
          picker: {
            title: "Cartografia emocional",
            subtitle: "Escolha uma região.",
            selectedCount: "{{count}} selecionada(s)",
            uncategorized: "Sem quadrante",
            emptyQuadrant: "Nenhuma emoção nesta região.",
            quickCreate: "Nova emoção nesta região",
            importPresets: "Usar presets calibrados",
          },
          colorGlyph: {
            quadrantLabel: "Quadrante emocional",
            noQuadrant: "Livre",
            colorLabel: "Cor",
            customHexLabel: "Hexadecimal",
            invalidHex: "Informe uma cor válida no formato #RRGGBB.",
            glyphLabel: "Glifo",
            noGlyph: "Sem glifo",
            previewLabel: "Prévia",
            previewFallback: "Nome da emoção",
          },
        },
        voice: {
          start: "Iniciar ditado por voz",
          stop: "Parar ditado por voz",
          listening: "Ouvindo em tempo real...",
          idleHint: "Toque no microfone.",
          unsupported: "O ditado por voz não está disponível neste navegador.",
          permissionDenied: "A permissão do microfone foi negada.",
          error: "Não foi possível transcrever agora.",
        },
        promoter: {
          title: "Promover termo",
          selectedTerm: "Termo selecionado",
          expandSelection: "Incluir próxima palavra",
          shrinkSelection: "Reduzir seleção",
          matchingSymbols: "Símbolos do seu repertório",
          noMatches: "Nenhum símbolo existente corresponde a este termo.",
          linkSymbol: 'Vincular "{{name}}"',
          alreadyLinked: "Já vinculado",
          createNew: 'Criar novo símbolo "{{term}}"',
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
