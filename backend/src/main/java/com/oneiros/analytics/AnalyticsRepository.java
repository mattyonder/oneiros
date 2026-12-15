package com.oneiros.analytics;

import com.oneiros.entry.Entry;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface AnalyticsRepository extends Repository<Entry, UUID> {

    @Query(
            value = """
                    SELECT
                        COUNT(*) AS totalEntries,
                        COUNT(*) FILTER (WHERE e.entry_type = 'DREAM') AS dreamCount,
                        COUNT(*) FILTER (WHERE e.entry_type = 'REFLECTION') AS reflectionCount
                    FROM entries e
                    WHERE e.user_id = :userId
                      AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                      AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                    """,
            nativeQuery = true
    )
    EntryTotalsProjection findEntryTotals(
            @Param("userId") UUID userId,
            @Param("filter") AnalyticsFilter filter
    );

    @Query(
            value = """
                    SELECT
                        s.id AS id,
                        s.name AS name,
                        COUNT(es.entry_id) AS occurrenceCount,
                        CAST(NULL AS VARCHAR) AS colorHex,
                        sc.name AS categoryName
                    FROM entry_symbols es
                    INNER JOIN entries e ON e.id = es.entry_id
                    INNER JOIN symbols s ON s.id = es.symbol_id
                    INNER JOIN symbol_categories sc ON sc.id = s.category_id
                    WHERE e.user_id = :userId
                      AND s.user_id = :userId
                      AND sc.user_id = :userId
                      AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                      AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                    GROUP BY s.id, s.name, sc.name
                    ORDER BY occurrenceCount DESC, LOWER(s.name) ASC, s.name ASC
                    LIMIT :limit
                    """,
            nativeQuery = true
    )
    List<RankingItemProjection> findTopSymbols(
            @Param("userId") UUID userId,
            @Param("filter") AnalyticsFilter filter,
            @Param("limit") int limit
    );

    @Query(
            value = """
                    SELECT
                        em.id AS id,
                        em.name AS name,
                        COUNT(ee.entry_id) AS occurrenceCount,
                        em.color_hex AS colorHex,
                        CAST(NULL AS VARCHAR) AS categoryName
                    FROM entry_emotions ee
                    INNER JOIN entries e ON e.id = ee.entry_id
                    INNER JOIN emotions em ON em.id = ee.emotion_id
                    WHERE e.user_id = :userId
                      AND em.user_id = :userId
                      AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                      AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                    GROUP BY em.id, em.name, em.color_hex
                    ORDER BY occurrenceCount DESC, LOWER(em.name) ASC, em.name ASC
                    LIMIT :limit
                    """,
            nativeQuery = true
    )
    List<RankingItemProjection> findTopEmotions(
            @Param("userId") UUID userId,
            @Param("filter") AnalyticsFilter filter,
            @Param("limit") int limit
    );

    @Query(
            value = """
                    SELECT
                        t.id AS id,
                        t.name AS name,
                        COUNT(et.entry_id) AS occurrenceCount,
                        CAST(NULL AS VARCHAR) AS colorHex,
                        CAST(NULL AS VARCHAR) AS categoryName
                    FROM entry_tags et
                    INNER JOIN entries e ON e.id = et.entry_id
                    INNER JOIN tags t ON t.id = et.tag_id
                    WHERE e.user_id = :userId
                      AND t.user_id = :userId
                      AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                      AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                    GROUP BY t.id, t.name
                    ORDER BY occurrenceCount DESC, LOWER(t.name) ASC, t.name ASC
                    LIMIT :limit
                    """,
            nativeQuery = true
    )
    List<RankingItemProjection> findTopTags(
            @Param("userId") UUID userId,
            @Param("filter") AnalyticsFilter filter,
            @Param("limit") int limit
    );

    @Query(
            value = """
                    SELECT
                        CAST(
                            date_trunc(
                                CASE WHEN :#{#filter.period().name()} = 'WEEK' THEN 'week' ELSE 'month' END,
                                e.occurred_at
                            ) AS DATE
                        ) AS periodStart,
                        COUNT(*) AS totalEntries,
                        COUNT(*) FILTER (WHERE e.entry_type = 'DREAM') AS dreamCount,
                        COUNT(*) FILTER (WHERE e.entry_type = 'REFLECTION') AS reflectionCount
                    FROM entries e
                    WHERE e.user_id = :userId
                      AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                      AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                    GROUP BY 1
                    ORDER BY 1 ASC
                    """,
            nativeQuery = true
    )
    List<TimelinePointProjection> findTimeline(
            @Param("userId") UUID userId,
            @Param("filter") AnalyticsFilter filter
    );

    @Query(
            value = """
                    WITH nodes AS (
                        SELECT
                            s.id AS referenceId,
                            s.name AS label,
                            'SYMBOL' AS nodeType,
                            COUNT(es.entry_id) AS occurrenceCount,
                            CAST(NULL AS VARCHAR) AS colorHex,
                            sc.name AS categoryName
                        FROM entry_symbols es
                        INNER JOIN entries e ON e.id = es.entry_id
                        INNER JOIN symbols s ON s.id = es.symbol_id
                        INNER JOIN symbol_categories sc ON sc.id = s.category_id
                        WHERE e.user_id = :userId
                          AND s.user_id = :userId
                          AND sc.user_id = :userId
                          AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                          AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                        GROUP BY s.id, s.name, sc.name
                        UNION ALL
                        SELECT
                            em.id AS referenceId,
                            em.name AS label,
                            'EMOTION' AS nodeType,
                            COUNT(ee.entry_id) AS occurrenceCount,
                            em.color_hex AS colorHex,
                            CAST(NULL AS VARCHAR) AS categoryName
                        FROM entry_emotions ee
                        INNER JOIN entries e ON e.id = ee.entry_id
                        INNER JOIN emotions em ON em.id = ee.emotion_id
                        WHERE e.user_id = :userId
                          AND em.user_id = :userId
                          AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                          AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                        GROUP BY em.id, em.name, em.color_hex
                        UNION ALL
                        SELECT
                            t.id AS referenceId,
                            t.name AS label,
                            'TAG' AS nodeType,
                            COUNT(et.entry_id) AS occurrenceCount,
                            CAST(NULL AS VARCHAR) AS colorHex,
                            CAST(NULL AS VARCHAR) AS categoryName
                        FROM entry_tags et
                        INNER JOIN entries e ON e.id = et.entry_id
                        INNER JOIN tags t ON t.id = et.tag_id
                        WHERE e.user_id = :userId
                          AND t.user_id = :userId
                          AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                          AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                        GROUP BY t.id, t.name
                    )
                    SELECT *
                    FROM nodes
                    ORDER BY occurrenceCount DESC, LOWER(label) ASC, label ASC
                    """,
            nativeQuery = true
    )
    List<GraphNodeProjection> findGraphNodes(
            @Param("userId") UUID userId,
            @Param("filter") AnalyticsFilter filter
    );

    @Query(
            value = """
                    WITH filtered_entries AS (
                        SELECT e.id
                        FROM entries e
                        WHERE e.user_id = :userId
                          AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                          AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                    ),
                    entry_elements AS (
                        SELECT es.entry_id, s.id AS node_id
                        FROM entry_symbols es
                        INNER JOIN filtered_entries fe ON fe.id = es.entry_id
                        INNER JOIN symbols s ON s.id = es.symbol_id AND s.user_id = :userId
                        UNION ALL
                        SELECT ee.entry_id, em.id AS node_id
                        FROM entry_emotions ee
                        INNER JOIN filtered_entries fe ON fe.id = ee.entry_id
                        INNER JOIN emotions em ON em.id = ee.emotion_id AND em.user_id = :userId
                        UNION ALL
                        SELECT et.entry_id, t.id AS node_id
                        FROM entry_tags et
                        INNER JOIN filtered_entries fe ON fe.id = et.entry_id
                        INNER JOIN tags t ON t.id = et.tag_id AND t.user_id = :userId
                    )
                    SELECT
                        a.node_id AS sourceNodeId,
                        b.node_id AS targetNodeId,
                        COUNT(*) AS sharedEntriesCount
                    FROM entry_elements a
                    INNER JOIN entry_elements b
                        ON a.entry_id = b.entry_id
                       AND a.node_id < b.node_id
                    GROUP BY a.node_id, b.node_id
                    ORDER BY sharedEntriesCount DESC, a.node_id ASC, b.node_id ASC
                    """,
            nativeQuery = true
    )
    List<GraphEdgeProjection> findGraphEdges(
            @Param("userId") UUID userId,
            @Param("filter") AnalyticsFilter filter
    );
}
