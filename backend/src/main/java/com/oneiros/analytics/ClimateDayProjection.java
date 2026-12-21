package com.oneiros.analytics;

import java.time.LocalDate;
import java.util.UUID;

public interface ClimateDayProjection {

    LocalDate getActivityDate();

    long getEntryCount();

    boolean getHasRecallLog();

    String getDominantQuadrant();

    UUID getDominantEmotionId();

    String getDominantEmotionName();

    String getDominantEmotionColorHex();

    String getDominantEmotionGlyph();

    String getDominantEmotionQuadrant();

    Long getDominantEmotionCount();

    long getHighEnergyPositiveCount();

    long getHighEnergyNegativeCount();

    long getLowEnergyNegativeCount();

    long getLowEnergyPositiveCount();
}
