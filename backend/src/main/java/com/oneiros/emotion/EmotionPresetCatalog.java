package com.oneiros.emotion;

import java.util.List;
import java.util.Locale;

public final class EmotionPresetCatalog {

    private record PresetDefinition(
            String namePt,
            String nameEn,
            String colorHex,
            EmotionQuadrant quadrant,
            String glyph
    ) {
    }

    private static final List<PresetDefinition> PRESETS = List.of(
            new PresetDefinition(
                    "Êxtase / Assombro",
                    "Ecstasy / Wonder",
                    "#ECBC5E",
                    EmotionQuadrant.HIGH_ENERGY_POSITIVE,
                    "star"
            ),
            new PresetDefinition(
                    "Euforia / Curiosidade",
                    "Euphoria / Curiosity",
                    "#F4A16D",
                    EmotionQuadrant.HIGH_ENERGY_POSITIVE,
                    "sun"
            ),
            new PresetDefinition(
                    "Medo / Angústia",
                    "Fear / Anguish",
                    "#ED8174",
                    EmotionQuadrant.HIGH_ENERGY_NEGATIVE,
                    "triangle"
            ),
            new PresetDefinition(
                    "Tensão / Estranheza",
                    "Tension / Unease",
                    "#D88FC8",
                    EmotionQuadrant.HIGH_ENERGY_NEGATIVE,
                    "diamond"
            ),
            new PresetDefinition(
                    "Melancolia / Luto",
                    "Melancholy / Grief",
                    "#73ADE7",
                    EmotionQuadrant.LOW_ENERGY_NEGATIVE,
                    "droplet"
            ),
            new PresetDefinition(
                    "Nostalgia / Bruma",
                    "Nostalgia / Mist",
                    "#ADA4E6",
                    EmotionQuadrant.LOW_ENERGY_NEGATIVE,
                    "wave"
            ),
            new PresetDefinition(
                    "Serenidade / Paz",
                    "Serenity / Peace",
                    "#67C9B1",
                    EmotionQuadrant.LOW_ENERGY_POSITIVE,
                    "circle"
            ),
            new PresetDefinition(
                    "Acolhimento / Calma",
                    "Warmth / Calm",
                    "#9ACA90",
                    EmotionQuadrant.LOW_ENERGY_POSITIVE,
                    "leaf"
            )
    );

    private EmotionPresetCatalog() {
    }

    public static List<EmotionPresetResponse> forLocale(Locale locale) {
        boolean isEnglish = locale != null && "en".equalsIgnoreCase(locale.getLanguage());
        return PRESETS.stream()
                .map(preset -> new EmotionPresetResponse(
                        isEnglish ? preset.nameEn() : preset.namePt(),
                        preset.colorHex(),
                        preset.quadrant(),
                        preset.glyph()
                ))
                .toList();
    }
}
