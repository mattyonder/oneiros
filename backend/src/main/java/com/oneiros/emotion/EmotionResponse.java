package com.oneiros.emotion;

import java.time.OffsetDateTime;
import java.util.UUID;

public record EmotionResponse(
        UUID id,
        String name,
        String colorHex,
        EmotionQuadrant quadrant,
        String glyph,
        OffsetDateTime createdAt
) {

    public static EmotionResponse from(Emotion emotion) {
        return new EmotionResponse(
                emotion.getId(),
                emotion.getName(),
                emotion.getColorHex(),
                emotion.getQuadrant(),
                emotion.getGlyph(),
                emotion.getCreatedAt()
        );
    }
}
