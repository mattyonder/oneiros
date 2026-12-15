package com.oneiros.symbolcategory;

public record SymbolCategoryFilter(
        String name
) {

    public static SymbolCategoryFilter empty() {
        return new SymbolCategoryFilter(null);
    }

    public SymbolCategoryFilter normalized() {
        String normalizedName = name == null || name.isBlank() ? null : name.trim();
        return new SymbolCategoryFilter(normalizedName);
    }
}
