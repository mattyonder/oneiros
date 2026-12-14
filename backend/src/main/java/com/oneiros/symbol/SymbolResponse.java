package com.oneiros.symbol;

import java.time.OffsetDateTime;
import java.util.UUID;

public record SymbolResponse(
        UUID id,
        UUID categoryId,
        String categoryName,
        String name,
        String personalNotes,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {

    public static SymbolResponse from(Symbol symbol, String categoryName) {
        return new SymbolResponse(
                symbol.getId(),
                symbol.getCategoryId(),
                categoryName,
                symbol.getName(),
                symbol.getPersonalNotes(),
                symbol.getCreatedAt(),
                symbol.getUpdatedAt()
        );
    }
}
