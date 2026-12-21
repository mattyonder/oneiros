package com.oneiros.analytics;

import com.oneiros.emotion.EmotionQuadrant;
import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class QuadrantDistributionItem {

    EmotionQuadrant quadrant;
    long occurrenceCount;
    double percentage;
}
