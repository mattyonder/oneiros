package com.oneiros.emotion;

public record EmotionFilter(
        String name
) {

    public static EmotionFilter empty() {
        return new EmotionFilter(null);
    }

    public EmotionFilter normalized() {
        String normalizedName = name == null || name.isBlank() ? null : name.trim();
        return new EmotionFilter(normalizedName);
    }
}
