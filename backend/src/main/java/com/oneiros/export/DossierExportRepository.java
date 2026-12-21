package com.oneiros.export;

import com.oneiros.entry.Entry;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface DossierExportRepository extends Repository<Entry, UUID> {

    @Query(
            value = """
                    SELECT e.*
                    FROM entries e
                    WHERE e.user_id = :userId
                      AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                      AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                      AND (CAST(:#{#filter.entryType()?.name()} AS VARCHAR) IS NULL OR e.entry_type = CAST(:#{#filter.entryType()?.name()} AS VARCHAR))
                      AND (:#{#filter.effectiveIncludeDrafts()} = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    ORDER BY e.occurred_at ASC, e.created_at ASC
                    """,
            nativeQuery = true
    )
    List<Entry> findChronologicalEntries(
            @Param("userId") UUID userId,
            @Param("filter") DossierExportFilter filter
    );

    @Query(
            value = """
                    SELECT
                        COUNT(*) AS totalEntries,
                        COUNT(*) FILTER (WHERE e.entry_type = 'DREAM') AS dreamCount,
                        COUNT(*) FILTER (WHERE e.entry_type = 'REFLECTION') AS reflectionCount,
                        COUNT(*) FILTER (WHERE e.entry_status = CAST('DRAFT' AS entry_status)) AS draftCount,
                        AVG(e.clarity_level) FILTER (WHERE e.entry_type = 'DREAM' AND e.clarity_level IS NOT NULL) AS averageDreamClarity,
                        MIN(e.occurred_at) AS firstOccurredAt,
                        MAX(e.occurred_at) AS lastOccurredAt
                    FROM entries e
                    WHERE e.user_id = :userId
                      AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                      AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                      AND (CAST(:#{#filter.entryType()?.name()} AS VARCHAR) IS NULL OR e.entry_type = CAST(:#{#filter.entryType()?.name()} AS VARCHAR))
                      AND (:#{#filter.effectiveIncludeDrafts()} = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    """,
            nativeQuery = true
    )
    DossierMetricsProjection findPeriodMetrics(
            @Param("userId") UUID userId,
            @Param("filter") DossierExportFilter filter
    );

    @Query(
            value = """
                    SELECT
                        e.dream_subtype AS dreamSubtype,
                        COUNT(*) AS occurrenceCount
                    FROM entries e
                    WHERE e.user_id = :userId
                      AND e.entry_type = 'DREAM'
                      AND e.dream_subtype IS NOT NULL
                      AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                      AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                      AND (CAST(:#{#filter.entryType()?.name()} AS VARCHAR) IS NULL OR e.entry_type = CAST(:#{#filter.entryType()?.name()} AS VARCHAR))
                      AND (:#{#filter.effectiveIncludeDrafts()} = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    GROUP BY e.dream_subtype
                    ORDER BY occurrenceCount DESC, e.dream_subtype ASC
                    """,
            nativeQuery = true
    )
    List<DossierSubtypeCountProjection> findDreamSubtypeDistribution(
            @Param("userId") UUID userId,
            @Param("filter") DossierExportFilter filter
    );

    @Query(
            value = """
                    SELECT COUNT(*)
                    FROM recall_logs rl
                    WHERE rl.user_id = :userId
                      AND (CAST(:startDate AS DATE) IS NULL OR rl.logged_date >= CAST(:startDate AS DATE))
                      AND (CAST(:endDate AS DATE) IS NULL OR rl.logged_date <= CAST(:endDate AS DATE))
                    """,
            nativeQuery = true
    )
    long countRecallLogsInPeriod(
            @Param("userId") UUID userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    @Query(
            value = """
                    SELECT
                        s.name AS name,
                        sc.name AS secondaryLabel,
                        COUNT(es.entry_id) AS occurrenceCount
                    FROM entry_symbols es
                    INNER JOIN entries e ON e.id = es.entry_id
                    INNER JOIN symbols s ON s.id = es.symbol_id
                    INNER JOIN symbol_categories sc ON sc.id = s.category_id
                    WHERE e.user_id = :userId
                      AND s.user_id = :userId
                      AND sc.user_id = :userId
                      AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                      AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                      AND (CAST(:#{#filter.entryType()?.name()} AS VARCHAR) IS NULL OR e.entry_type = CAST(:#{#filter.entryType()?.name()} AS VARCHAR))
                      AND (:#{#filter.effectiveIncludeDrafts()} = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    GROUP BY s.id, s.name, sc.name
                    ORDER BY occurrenceCount DESC, LOWER(s.name) ASC, s.name ASC
                    LIMIT :limit
                    """,
            nativeQuery = true
    )
    List<DossierRankingProjection> findTopSymbols(
            @Param("userId") UUID userId,
            @Param("filter") DossierExportFilter filter,
            @Param("limit") int limit
    );

    @Query(
            value = """
                    SELECT
                        em.name AS name,
                        CAST(em.quadrant AS VARCHAR) AS secondaryLabel,
                        COUNT(ee.entry_id) AS occurrenceCount
                    FROM entry_emotions ee
                    INNER JOIN entries e ON e.id = ee.entry_id
                    INNER JOIN emotions em ON em.id = ee.emotion_id
                    WHERE e.user_id = :userId
                      AND em.user_id = :userId
                      AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                      AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                      AND (CAST(:#{#filter.entryType()?.name()} AS VARCHAR) IS NULL OR e.entry_type = CAST(:#{#filter.entryType()?.name()} AS VARCHAR))
                      AND (:#{#filter.effectiveIncludeDrafts()} = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    GROUP BY em.id, em.name, em.quadrant
                    ORDER BY occurrenceCount DESC, LOWER(em.name) ASC, em.name ASC
                    LIMIT :limit
                    """,
            nativeQuery = true
    )
    List<DossierRankingProjection> findTopEmotions(
            @Param("userId") UUID userId,
            @Param("filter") DossierExportFilter filter,
            @Param("limit") int limit
    );

    @Query(
            value = """
                    SELECT
                        t.name AS name,
                        CAST(NULL AS VARCHAR) AS secondaryLabel,
                        COUNT(et.entry_id) AS occurrenceCount
                    FROM entry_tags et
                    INNER JOIN entries e ON e.id = et.entry_id
                    INNER JOIN tags t ON t.id = et.tag_id
                    WHERE e.user_id = :userId
                      AND t.user_id = :userId
                      AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                      AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                      AND (CAST(:#{#filter.entryType()?.name()} AS VARCHAR) IS NULL OR e.entry_type = CAST(:#{#filter.entryType()?.name()} AS VARCHAR))
                      AND (:#{#filter.effectiveIncludeDrafts()} = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    GROUP BY t.id, t.name
                    ORDER BY occurrenceCount DESC, LOWER(t.name) ASC, t.name ASC
                    LIMIT :limit
                    """,
            nativeQuery = true
    )
    List<DossierRankingProjection> findTopTags(
            @Param("userId") UUID userId,
            @Param("filter") DossierExportFilter filter,
            @Param("limit") int limit
    );
}
