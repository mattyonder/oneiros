package com.oneiros.symbolcategory;

import java.time.OffsetDateTime;
import java.util.UUID;

public record SymbolCategoryResponse(
        UUID id,
        String name,
        String description,
        OffsetDateTime createdAt
) {

    public static SymbolCategoryResponse from(SymbolCategory category) {
        return new SymbolCategoryResponse(
                category.getId(),
                category.getName(),
                category.getDescription(),
                category.getCreatedAt()
        );
    }
}
