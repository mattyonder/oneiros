package com.oneiros.analytics;

import java.util.UUID;

public record RankingItemResponse(
        UUID id,
        String name,
        long occurrenceCount,
        String colorHex,
        String categoryName
) {

    public static RankingItemResponse from(RankingItemProjection projection) {
        return new RankingItemResponse(
                projection.getId(),
                projection.getName(),
                projection.getOccurrenceCount(),
                projection.getColorHex(),
                projection.getCategoryName()
        );
    }
}
