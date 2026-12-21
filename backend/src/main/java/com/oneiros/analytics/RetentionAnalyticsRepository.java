package com.oneiros.analytics;

import com.oneiros.entry.Entry;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface RetentionAnalyticsRepository extends Repository<Entry, UUID> {

    @Query(
            value = """
                    WITH filtered_entries AS (
                        SELECT e.id, e.occurred_at, e.entry_type
                        FROM entries e
                        WHERE e.user_id = :userId
                          AND e.occurred_at >= :startDate
                          AND e.occurred_at <= :endDate
                          AND (:includeDrafts = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    ),
                    filtered_recalls AS (
                        SELECT rl.logged_date
                        FROM recall_logs rl
                        WHERE rl.user_id = :userId
                          AND rl.logged_date >= :startDate
                          AND rl.logged_date <= :endDate
                    ),
                    active_dates AS (
                        SELECT occurred_at AS activity_date FROM filtered_entries
                        UNION
                        SELECT logged_date AS activity_date FROM filtered_recalls
                    )
                    SELECT
                        (SELECT COUNT(*) FROM filtered_entries) AS totalEntries,
                        (SELECT COUNT(*) FROM filtered_entries WHERE entry_type = 'DREAM') AS totalDreamEntries,
                        (SELECT COUNT(*) FROM filtered_entries WHERE entry_type = 'REFLECTION') AS totalReflectionEntries,
                        (SELECT COUNT(*) FROM filtered_recalls) AS totalRecallLogs,
                        (SELECT COUNT(*) FROM active_dates) AS activeDays
                    """,
            nativeQuery = true
    )
    ClimateOverviewProjection findMonthlyOverview(
            @Param("userId") UUID userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("includeDrafts") boolean includeDrafts
    );

    @Query(
            value = """
                    WITH filtered_entries AS (
                        SELECT e.id, e.occurred_at
                        FROM entries e
                        WHERE e.user_id = :userId
                          AND e.occurred_at >= :startDate
                          AND e.occurred_at <= :endDate
                          AND (:includeDrafts = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    ),
                    filtered_recalls AS (
                        SELECT DISTINCT rl.logged_date
                        FROM recall_logs rl
                        WHERE rl.user_id = :userId
                          AND rl.logged_date >= :startDate
                          AND rl.logged_date <= :endDate
                    ),
                    active_dates AS (
                        SELECT occurred_at AS activity_date FROM filtered_entries
                        UNION
                        SELECT logged_date AS activity_date FROM filtered_recalls
                    ),
                    daily_entry_counts AS (
                        SELECT occurred_at AS activity_date, COUNT(*) AS entry_count
                        FROM filtered_entries
                        GROUP BY occurred_at
                    ),
                    day_emotion_links AS (
                        SELECT
                            fe.occurred_at AS activity_date,
                            em.id AS emotion_id,
                            em.name AS emotion_name,
                            em.color_hex AS color_hex,
                            em.glyph AS glyph,
                            CAST(em.quadrant AS VARCHAR) AS quadrant
                        FROM filtered_entries fe
                        INNER JOIN entry_emotions ee ON ee.entry_id = fe.id
                        INNER JOIN emotions em ON em.id = ee.emotion_id AND em.user_id = :userId
                    ),
                    quadrant_pivot AS (
                        SELECT
                            activity_date,
                            COUNT(*) FILTER (WHERE quadrant = 'HIGH_ENERGY_POSITIVE') AS q1_count,
                            COUNT(*) FILTER (WHERE quadrant = 'HIGH_ENERGY_NEGATIVE') AS q2_count,
                            COUNT(*) FILTER (WHERE quadrant = 'LOW_ENERGY_NEGATIVE') AS q3_count,
                            COUNT(*) FILTER (WHERE quadrant = 'LOW_ENERGY_POSITIVE') AS q4_count
                        FROM day_emotion_links
                        GROUP BY activity_date
                    ),
                    ranked_quadrants AS (
                        SELECT
                            activity_date,
                            quadrant,
                            ROW_NUMBER() OVER (
                                PARTITION BY activity_date
                                ORDER BY
                                    COUNT(*) DESC,
                                    CASE quadrant
                                        WHEN 'HIGH_ENERGY_POSITIVE' THEN 1
                                        WHEN 'HIGH_ENERGY_NEGATIVE' THEN 2
                                        WHEN 'LOW_ENERGY_NEGATIVE' THEN 3
                                        WHEN 'LOW_ENERGY_POSITIVE' THEN 4
                                        ELSE 5
                                    END ASC
                            ) AS rn
                        FROM day_emotion_links
                        WHERE quadrant IS NOT NULL
                        GROUP BY activity_date, quadrant
                    ),
                    ranked_emotions AS (
                        SELECT
                            activity_date,
                            emotion_id,
                            emotion_name,
                            color_hex,
                            glyph,
                            quadrant,
                            COUNT(*) AS emotion_count,
                            ROW_NUMBER() OVER (
                                PARTITION BY activity_date
                                ORDER BY
                                    COUNT(*) DESC,
                                    CASE WHEN quadrant IS NOT NULL THEN 0 ELSE 1 END ASC,
                                    LOWER(emotion_name) ASC,
                                    emotion_name ASC,
                                    emotion_id ASC
                            ) AS rn
                        FROM day_emotion_links
                        GROUP BY activity_date, emotion_id, emotion_name, color_hex, glyph, quadrant
                    )
                    SELECT
                        ad.activity_date AS activityDate,
                        COALESCE(dec.entry_count, 0) AS entryCount,
                        (fr.logged_date IS NOT NULL) AS hasRecallLog,
                        rq.quadrant AS dominantQuadrant,
                        re.emotion_id AS dominantEmotionId,
                        re.emotion_name AS dominantEmotionName,
                        re.color_hex AS dominantEmotionColorHex,
                        re.glyph AS dominantEmotionGlyph,
                        re.quadrant AS dominantEmotionQuadrant,
                        re.emotion_count AS dominantEmotionCount,
                        COALESCE(qp.q1_count, 0) AS highEnergyPositiveCount,
                        COALESCE(qp.q2_count, 0) AS highEnergyNegativeCount,
                        COALESCE(qp.q3_count, 0) AS lowEnergyNegativeCount,
                        COALESCE(qp.q4_count, 0) AS lowEnergyPositiveCount
                    FROM active_dates ad
                    LEFT JOIN daily_entry_counts dec ON dec.activity_date = ad.activity_date
                    LEFT JOIN filtered_recalls fr ON fr.logged_date = ad.activity_date
                    LEFT JOIN quadrant_pivot qp ON qp.activity_date = ad.activity_date
                    LEFT JOIN ranked_quadrants rq ON rq.activity_date = ad.activity_date AND rq.rn = 1
                    LEFT JOIN ranked_emotions re ON re.activity_date = ad.activity_date AND re.rn = 1
                    ORDER BY ad.activity_date ASC
                    """,
            nativeQuery = true
    )
    List<ClimateDayProjection> findDailyClimateActivity(
            @Param("userId") UUID userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("includeDrafts") boolean includeDrafts
    );

    @Query(
            value = """
                    SELECT
                        e.occurred_at AS activityDate,
                        em.id AS emotionId,
                        em.name AS name,
                        em.color_hex AS colorHex,
                        em.glyph AS glyph,
                        CAST(em.quadrant AS VARCHAR) AS quadrant,
                        COUNT(*) AS occurrenceCount
                    FROM entries e
                    INNER JOIN entry_emotions ee ON ee.entry_id = e.id
                    INNER JOIN emotions em ON em.id = ee.emotion_id AND em.user_id = :userId
                    WHERE e.user_id = :userId
                      AND e.occurred_at >= :startDate
                      AND e.occurred_at <= :endDate
                      AND (:includeDrafts = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    GROUP BY e.occurred_at, em.id, em.name, em.color_hex, em.glyph, em.quadrant
                    ORDER BY e.occurred_at ASC, occurrenceCount DESC, LOWER(em.name) ASC, em.name ASC
                    """,
            nativeQuery = true
    )
    List<ClimateDayEmotionProjection> findDailyEmotions(
            @Param("userId") UUID userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("includeDrafts") boolean includeDrafts
    );

    @Query(
            value = """
                    SELECT
                        COALESCE(CAST(em.quadrant AS VARCHAR), 'UNASSIGNED') AS quadrant,
                        COUNT(*) AS occurrenceCount
                    FROM entry_emotions ee
                    INNER JOIN entries e ON e.id = ee.entry_id
                    INNER JOIN emotions em ON em.id = ee.emotion_id
                    WHERE e.user_id = :userId
                      AND em.user_id = :userId
                      AND e.occurred_at >= :startDate
                      AND e.occurred_at <= :endDate
                      AND (:includeDrafts = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    GROUP BY COALESCE(CAST(em.quadrant AS VARCHAR), 'UNASSIGNED')
                    """,
            nativeQuery = true
    )
    List<QuadrantCountProjection> findQuadrantDistribution(
            @Param("userId") UUID userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("includeDrafts") boolean includeDrafts
    );

    @Query(
            value = """
                    WITH current_entries AS (
                        SELECT e.id, e.occurred_at, e.entry_type, e.entry_status, e.clarity_level
                        FROM entries e
                        WHERE e.user_id = :userId
                          AND e.occurred_at >= :startDate
                          AND e.occurred_at <= :endDate
                          AND (:includeDrafts = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    ),
                    current_recalls AS (
                        SELECT rl.logged_date
                        FROM recall_logs rl
                        WHERE rl.user_id = :userId
                          AND rl.logged_date >= :startDate
                          AND rl.logged_date <= :endDate
                    ),
                    current_active_days AS (
                        SELECT occurred_at AS activity_date FROM current_entries
                        UNION
                        SELECT logged_date AS activity_date FROM current_recalls
                    ),
                    previous_entries AS (
                        SELECT e.id, e.occurred_at
                        FROM entries e
                        WHERE e.user_id = :userId
                          AND e.occurred_at >= :previousStartDate
                          AND e.occurred_at <= :previousEndDate
                          AND (:includeDrafts = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    ),
                    previous_recalls AS (
                        SELECT rl.logged_date
                        FROM recall_logs rl
                        WHERE rl.user_id = :userId
                          AND rl.logged_date >= :previousStartDate
                          AND rl.logged_date <= :previousEndDate
                    ),
                    previous_active_days AS (
                        SELECT occurred_at AS activity_date FROM previous_entries
                        UNION
                        SELECT logged_date AS activity_date FROM previous_recalls
                    )
                    SELECT
                        (SELECT COUNT(*) FROM current_entries) AS totalEntries,
                        (SELECT COUNT(*) FROM current_entries WHERE entry_type = 'DREAM') AS dreamCount,
                        (SELECT COUNT(*) FROM current_entries WHERE entry_type = 'REFLECTION') AS reflectionCount,
                        (SELECT COUNT(*) FROM current_entries WHERE entry_status = CAST('DRAFT' AS entry_status)) AS draftCount,
                        (SELECT COUNT(*) FROM current_recalls) AS recallLogCount,
                        (SELECT COUNT(*) FROM current_active_days) AS activeDaysCount,
                        (SELECT AVG(clarity_level) FROM current_entries WHERE entry_type = 'DREAM' AND clarity_level IS NOT NULL) AS averageClarity,
                        (SELECT COUNT(*) FROM previous_entries) AS previousWeekTotalEntries,
                        (SELECT COUNT(*) FROM previous_active_days) AS previousWeekActiveDays,
                        (SELECT COUNT(*) FROM previous_recalls) AS previousWeekRecallLogs
                    """,
            nativeQuery = true
    )
    WeeklyOverviewProjection findWeeklyOverview(
            @Param("userId") UUID userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("previousStartDate") LocalDate previousStartDate,
            @Param("previousEndDate") LocalDate previousEndDate,
            @Param("includeDrafts") boolean includeDrafts
    );

    @Query(
            value = """
                    SELECT
                        s.id AS id,
                        s.name AS name,
                        COUNT(DISTINCT es.entry_id) AS occurrenceCount,
                        CAST(NULL AS VARCHAR) AS colorHex,
                        sc.name AS categoryName
                    FROM entry_symbols es
                    INNER JOIN entries e ON e.id = es.entry_id
                    INNER JOIN symbols s ON s.id = es.symbol_id
                    INNER JOIN symbol_categories sc ON sc.id = s.category_id
                    WHERE e.user_id = :userId
                      AND s.user_id = :userId
                      AND sc.user_id = :userId
                      AND e.occurred_at >= :startDate
                      AND e.occurred_at <= :endDate
                      AND (:includeDrafts = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    GROUP BY s.id, s.name, sc.name
                    ORDER BY occurrenceCount DESC, LOWER(s.name) ASC, s.name ASC
                    LIMIT :limit
                    """,
            nativeQuery = true
    )
    List<RankingItemProjection> findWeeklyTopSymbols(
            @Param("userId") UUID userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("includeDrafts") boolean includeDrafts,
            @Param("limit") int limit
    );

    @Query(
            value = """
                    SELECT
                        em.id AS id,
                        em.name AS name,
                        em.color_hex AS colorHex,
                        em.glyph AS glyph,
                        CAST(em.quadrant AS VARCHAR) AS quadrant,
                        COUNT(DISTINCT ee.entry_id) AS occurrenceCount
                    FROM entry_emotions ee
                    INNER JOIN entries e ON e.id = ee.entry_id
                    INNER JOIN emotions em ON em.id = ee.emotion_id
                    WHERE e.user_id = :userId
                      AND em.user_id = :userId
                      AND e.occurred_at >= :startDate
                      AND e.occurred_at <= :endDate
                      AND (:includeDrafts = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    GROUP BY em.id, em.name, em.color_hex, em.glyph, em.quadrant
                    ORDER BY occurrenceCount DESC, LOWER(em.name) ASC, em.name ASC
                    LIMIT :limit
                    """,
            nativeQuery = true
    )
    List<WeeklyEmotionRankingProjection> findWeeklyTopEmotions(
            @Param("userId") UUID userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("includeDrafts") boolean includeDrafts,
            @Param("limit") int limit
    );

    @Query(
            value = """
                    SELECT
                        t.id AS id,
                        t.name AS name,
                        COUNT(DISTINCT et.entry_id) AS occurrenceCount,
                        CAST(NULL AS VARCHAR) AS colorHex,
                        CAST(NULL AS VARCHAR) AS categoryName
                    FROM entry_tags et
                    INNER JOIN entries e ON e.id = et.entry_id
                    INNER JOIN tags t ON t.id = et.tag_id
                    WHERE e.user_id = :userId
                      AND t.user_id = :userId
                      AND e.occurred_at >= :startDate
                      AND e.occurred_at <= :endDate
                      AND (:includeDrafts = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    GROUP BY t.id, t.name
                    ORDER BY occurrenceCount DESC, LOWER(t.name) ASC, t.name ASC
                    LIMIT :limit
                    """,
            nativeQuery = true
    )
    List<RankingItemProjection> findWeeklyTopTags(
            @Param("userId") UUID userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("includeDrafts") boolean includeDrafts,
            @Param("limit") int limit
    );

    @Query(
            value = """
                    WITH recurring_items AS (
                        SELECT
                            'SYMBOL' AS itemType,
                            s.id AS referenceId,
                            s.name AS name,
                            sc.name AS categoryName,
                            CAST(NULL AS VARCHAR) AS colorHex,
                            CAST(NULL AS VARCHAR) AS glyph,
                            CAST(NULL AS VARCHAR) AS quadrant,
                            COUNT(DISTINCT es.entry_id) AS occurrenceCount
                        FROM entry_symbols es
                        INNER JOIN entries e ON e.id = es.entry_id
                        INNER JOIN symbols s ON s.id = es.symbol_id
                        INNER JOIN symbol_categories sc ON sc.id = s.category_id
                        WHERE e.user_id = :userId
                          AND s.user_id = :userId
                          AND sc.user_id = :userId
                          AND e.occurred_at >= :startDate
                          AND e.occurred_at <= :endDate
                          AND (:includeDrafts = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                        GROUP BY s.id, s.name, sc.name
                        HAVING COUNT(DISTINCT es.entry_id) >= :minOccurrences
                        UNION ALL
                        SELECT
                            'EMOTION' AS itemType,
                            em.id AS referenceId,
                            em.name AS name,
                            CAST(NULL AS VARCHAR) AS categoryName,
                            em.color_hex AS colorHex,
                            em.glyph AS glyph,
                            CAST(em.quadrant AS VARCHAR) AS quadrant,
                            COUNT(DISTINCT ee.entry_id) AS occurrenceCount
                        FROM entry_emotions ee
                        INNER JOIN entries e ON e.id = ee.entry_id
                        INNER JOIN emotions em ON em.id = ee.emotion_id
                        WHERE e.user_id = :userId
                          AND em.user_id = :userId
                          AND e.occurred_at >= :startDate
                          AND e.occurred_at <= :endDate
                          AND (:includeDrafts = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                        GROUP BY em.id, em.name, em.color_hex, em.glyph, em.quadrant
                        HAVING COUNT(DISTINCT ee.entry_id) >= :minOccurrences
                    )
                    SELECT *
                    FROM recurring_items
                    ORDER BY occurrenceCount DESC, itemType ASC, LOWER(name) ASC, name ASC
                    LIMIT :limit
                    """,
            nativeQuery = true
    )
    List<WeeklyRecurrenceProjection> findWeeklyRecurrences(
            @Param("userId") UUID userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("includeDrafts") boolean includeDrafts,
            @Param("minOccurrences") int minOccurrences,
            @Param("limit") int limit
    );
}
