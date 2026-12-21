package com.oneiros.export;

import com.oneiros.entry.EntryType;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;

public record DossierExportFilter(
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate startDate,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate endDate,
        Boolean includeDrafts,
        Boolean includeFreeAssociations,
        EntryType entryType
) {

    public static DossierExportFilter empty() {
        return new DossierExportFilter(null, null, false, true, null);
    }

    public boolean effectiveIncludeDrafts() {
        return Boolean.TRUE.equals(includeDrafts);
    }

    public boolean effectiveIncludeFreeAssociations() {
        return includeFreeAssociations == null || includeFreeAssociations;
    }
}
