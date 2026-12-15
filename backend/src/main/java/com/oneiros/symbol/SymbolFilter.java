package com.oneiros.symbol;

import java.util.UUID;

public record SymbolFilter(
        String name,
        UUID categoryId
) {

    public static SymbolFilter empty() {
        return new SymbolFilter(null, null);
    }

    public SymbolFilter normalized() {
        String normalizedName = name == null || name.isBlank() ? null : name.trim();
        return new SymbolFilter(normalizedName, categoryId);
    }
}
