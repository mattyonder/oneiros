package com.oneiros.tag;

public record TagFilter(
        String name
) {

    public static TagFilter empty() {
        return new TagFilter(null);
    }

    public TagFilter normalized() {
        String normalizedName = name == null || name.isBlank() ? null : name.trim();
        return new TagFilter(normalizedName);
    }
}
