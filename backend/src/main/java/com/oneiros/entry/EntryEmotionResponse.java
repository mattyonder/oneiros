package com.oneiros.entry;

import com.oneiros.emotion.Emotion;
import java.util.UUID;

public record EntryEmotionResponse(
        UUID id,
        String name,
        String colorHex
) {

    public static EntryEmotionResponse from(Emotion emotion) {
        return new EntryEmotionResponse(
                emotion.getId(),
                emotion.getName(),
                emotion.getColorHex()
        );
    }
}
