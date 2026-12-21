package com.oneiros.analytics;

import com.oneiros.common.exception.FieldValidationException;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;

public record ConstellationGraphFilter(
        GraphNodeType centerType,
        UUID centerId,
        Integer depth,
        Integer minFrequency,
        Boolean includeDrafts,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate startDate,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate endDate,
        Integer limit
) {

    public static final int DEFAULT_DEPTH = 1;
    public static final int DEFAULT_MIN_FREQUENCY = 1;
    public static final int DEFAULT_LIMIT = 24;
    public static final int MAX_LIMIT = 100;

    public static ConstellationGraphFilter empty() {
        return new ConstellationGraphFilter(null, null, null, null, false, null, null, null);
    }

    public boolean hasCenter() {
        return centerType != null && centerId != null;
    }

    public int effectiveDepth() {
        return depth != null ? depth : DEFAULT_DEPTH;
    }

    public int effectiveMinFrequency() {
        return minFrequency != null ? minFrequency : DEFAULT_MIN_FREQUENCY;
    }

    public boolean effectiveIncludeDrafts() {
        return Boolean.TRUE.equals(includeDrafts);
    }

    public int effectiveLimit() {
        return limit != null ? limit : DEFAULT_LIMIT;
    }

    public void validate() {
        if ((centerType == null) != (centerId == null)) {
            throw new FieldValidationException("centerId", "analytics.error.centerPairRequired");
        }
        int resolvedDepth = effectiveDepth();
        if (resolvedDepth < 1 || resolvedDepth > 2) {
            throw new FieldValidationException("depth", "analytics.error.invalidDepth");
        }
        int resolvedMinFrequency = effectiveMinFrequency();
        if (resolvedMinFrequency < 1) {
            throw new FieldValidationException("minFrequency", "analytics.error.invalidMinFrequency");
        }
        int resolvedLimit = effectiveLimit();
        if (resolvedLimit < 1 || resolvedLimit > MAX_LIMIT) {
            throw new FieldValidationException("limit", "analytics.error.invalidLimit");
        }
        if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
            throw new FieldValidationException("startDate", "entry.error.invalidDateRange");
        }
    }
}
