package com.oneiros.entry;

import com.oneiros.symbol.Symbol;
import java.util.UUID;

public record EntrySymbolResponse(
        UUID id,
        UUID categoryId,
        String categoryName,
        String name
) {

    public static EntrySymbolResponse from(Symbol symbol, String categoryName) {
        return new EntrySymbolResponse(
                symbol.getId(),
                symbol.getCategoryId(),
                categoryName,
                symbol.getName()
        );
    }
}
