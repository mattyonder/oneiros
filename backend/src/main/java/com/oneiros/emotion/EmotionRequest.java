package com.oneiros.emotion;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EmotionRequest(
        @NotBlank(message = "{validation.emotion.name.notBlank}")
        @Size(max = 80, message = "{validation.emotion.name.size}")
        String name,

        @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "{validation.emotion.colorHex.invalid}")
        String colorHex,

        EmotionQuadrant quadrant,

        @Size(max = 40, message = "{validation.emotion.glyph.size}")
        String glyph
) {

    public EmotionRequest(String name, String colorHex) {
        this(name, colorHex, null, null);
    }
}
