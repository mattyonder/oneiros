package com.oneiros.entry;

import com.oneiros.emotion.Emotion;
import com.oneiros.emotion.EmotionQuadrant;
import java.util.UUID;

public record EntryEmotionResponse(
        UUID id,
        String name,
        String colorHex,
        EmotionQuadrant quadrant,
        String glyph
) {

    public EntryEmotionResponse(UUID id, String name, String colorHex) {
        this(id, name, colorHex, null, null);
    }

    public static EntryEmotionResponse from(Emotion emotion) {
        return new EntryEmotionResponse(
                emotion.getId(),
                emotion.getName(),
                emotion.getColorHex(),
                emotion.getQuadrant(),
                emotion.getGlyph()
        );
    }
}
