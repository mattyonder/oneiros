package com.oneiros.recalllog;

import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;

public record RecallLogFilter(
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate startDate,

        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate endDate
) {

    public static RecallLogFilter empty() {
        return new RecallLogFilter(null, null);
    }

    public RecallLogFilter normalized() {
        return new RecallLogFilter(startDate, endDate);
    }
}
