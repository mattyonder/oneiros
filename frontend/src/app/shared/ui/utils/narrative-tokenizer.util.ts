import { ISymbolItem } from "../models/domain-ui.types";

export interface INarrativeToken {
  id: string;
  text: string;
  normalized: string;
  isWord: boolean;
  wordIndex: number | null;
  paragraphIndex: number;
  linkedSymbol: ISymbolItem | null;
}

export interface INarrativeParagraph {
  index: number;
  tokens: INarrativeToken[];
}

export function normalizeTerm(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function tokenizeNarrative(
  rawNarrative: string,
  linkedSymbols: readonly ISymbolItem[] = []
): INarrativeParagraph[] {
  if (!rawNarrative) return [];

  const linkedByNormalized = new Map<string, ISymbolItem>();
  for (const symbol of linkedSymbols) {
    const key = normalizeTerm(symbol.name);
    if (key) linkedByNormalized.set(key, symbol);
  }

  const lines = rawNarrative.replace(/\r\n/g, "\n").split("\n");
  const paragraphs: INarrativeParagraph[] = [];
  let globalWordIndex = 0;

  lines.forEach((line, paragraphIndex) => {
    const rawParts = line.match(/[\p{L}\p{N}'’-]+|[^\p{L}\p{N}'’-]+/gu) ?? [];
    const tokens: INarrativeToken[] = rawParts.map((part, tokenIdx) => {
      const isWord = /^[\p{L}\p{N}'’-]+$/u.test(part);
      const normalized = isWord ? normalizeTerm(part) : "";
      const wordIndex = isWord ? globalWordIndex++ : null;

      return {
        id: `p${paragraphIndex}-t${tokenIdx}`,
        text: part,
        normalized,
        isWord,
        wordIndex,
        paragraphIndex,
        linkedSymbol: isWord ? (linkedByNormalized.get(normalized) ?? null) : null,
      };
    });

    const wordTokens = tokens.filter((token) => token.isWord);
    for (const symbol of linkedSymbols) {
      const symbolWords = normalizeTerm(symbol.name).split(/\s+/).filter(Boolean);
      if (symbolWords.length <= 1) continue;

      for (let i = 0; i <= wordTokens.length - symbolWords.length; i += 1) {
        let matches = true;
        for (let offset = 0; offset < symbolWords.length; offset += 1) {
          if (wordTokens[i + offset].normalized !== symbolWords[offset]) {
            matches = false;
            break;
          }
        }
        if (matches) {
          for (let offset = 0; offset < symbolWords.length; offset += 1) {
            wordTokens[i + offset].linkedSymbol = symbol;
          }
        }
      }
    }

    paragraphs.push({ index: paragraphIndex, tokens });
  });

  return paragraphs;
}

export function extractPhraseSpan(
  paragraphs: readonly INarrativeParagraph[],
  startWordIndex: number,
  wordCount: number
): string {
  const clampedCount = Math.max(1, Math.min(3, wordCount));
  const collected: string[] = [];

  for (const paragraph of paragraphs) {
    for (const token of paragraph.tokens) {
      if (!token.isWord || token.wordIndex === null) continue;
      if (token.wordIndex >= startWordIndex && token.wordIndex < startWordIndex + clampedCount) {
        collected.push(token.text);
      }
    }
  }

  return collected.join(" ").trim();
}

export function extractShortSelection(rawSelection: string): string | null {
  const cleaned = rawSelection
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return null;

  const words = cleaned.split(" ").filter(Boolean);
  if (words.length === 0 || words.length > 3) return null;

  return words.join(" ");
}
