package com.oneiros.emotion;

public record EmotionPresetResponse(
        String name,
        String colorHex,
        EmotionQuadrant quadrant,
        String glyph
) {
}
