package com.oneiros.analytics;

import com.oneiros.common.exception.FieldValidationException;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.util.regex.Pattern;

public record DreamClimateFilter(
        String month,
        Boolean includeDrafts
) {

    private static final Pattern YEAR_MONTH_PATTERN = Pattern.compile("^\\d{4}-(0[1-9]|1[0-2])$");

    public static DreamClimateFilter empty() {
        return new DreamClimateFilter(null, false);
    }

    public boolean effectiveIncludeDrafts() {
        return Boolean.TRUE.equals(includeDrafts);
    }

    public YearMonth resolveYearMonth() {
        if (month == null || month.isBlank()) {
            return YearMonth.now(ZoneOffset.UTC);
        }
        String trimmed = month.trim();
        if (!YEAR_MONTH_PATTERN.matcher(trimmed).matches()) {
            throw new FieldValidationException("month", "analytics.error.invalidMonth");
        }
        try {
            return YearMonth.parse(trimmed);
        } catch (DateTimeParseException ex) {
            throw new FieldValidationException("month", "analytics.error.invalidMonth");
        }
    }
}
