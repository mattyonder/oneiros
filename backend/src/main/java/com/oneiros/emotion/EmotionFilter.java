package com.oneiros.emotion;

public record EmotionFilter(
        String name,
        EmotionQuadrant quadrant
) {

    public EmotionFilter(String name) {
        this(name, null);
    }

    public static EmotionFilter empty() {
        return new EmotionFilter(null, null);
    }

    public EmotionFilter normalized() {
        String normalizedName = name == null || name.isBlank() ? null : name.trim();
        return new EmotionFilter(normalizedName, quadrant);
    }
}
