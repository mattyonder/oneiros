package com.oneiros.analytics;

import com.oneiros.entry.Entry;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface ConstellationRepository extends Repository<Entry, UUID> {

    @Query(
            value = """
                    WITH filtered_entries AS (
                        SELECT e.id
                        FROM entries e
                        WHERE e.user_id = :userId
                          AND (CAST(:startDate AS DATE) IS NULL OR e.occurred_at >= CAST(:startDate AS DATE))
                          AND (CAST(:endDate AS DATE) IS NULL OR e.occurred_at <= CAST(:endDate AS DATE))
                          AND (:includeDrafts = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    )
                    SELECT
                        s.id AS referenceId,
                        'SYMBOL' AS nodeType,
                        s.name AS label,
                        (
                            SELECT COUNT(DISTINCT es.entry_id)
                            FROM entry_symbols es
                            INNER JOIN filtered_entries fe ON fe.id = es.entry_id
                            WHERE es.symbol_id = s.id
                        ) AS occurrenceCount,
                        sc.name AS categoryName,
                        CAST(NULL AS VARCHAR) AS colorHex,
                        CAST(NULL AS VARCHAR) AS quadrant,
                        CAST(NULL AS VARCHAR) AS glyph
                    FROM symbols s
                    INNER JOIN symbol_categories sc ON sc.id = s.category_id AND sc.user_id = :userId
                    WHERE :nodeType = 'SYMBOL' AND s.id = :nodeId AND s.user_id = :userId
                    UNION ALL
                    SELECT
                        em.id AS referenceId,
                        'EMOTION' AS nodeType,
                        em.name AS label,
                        (
                            SELECT COUNT(DISTINCT ee.entry_id)
                            FROM entry_emotions ee
                            INNER JOIN filtered_entries fe ON fe.id = ee.entry_id
                            WHERE ee.emotion_id = em.id
                        ) AS occurrenceCount,
                        CAST(NULL AS VARCHAR) AS categoryName,
                        em.color_hex AS colorHex,
                        CAST(em.quadrant AS VARCHAR) AS quadrant,
                        em.glyph AS glyph
                    FROM emotions em
                    WHERE :nodeType = 'EMOTION' AND em.id = :nodeId AND em.user_id = :userId
                    UNION ALL
                    SELECT
                        t.id AS referenceId,
                        'TAG' AS nodeType,
                        t.name AS label,
                        (
                            SELECT COUNT(DISTINCT et.entry_id)
                            FROM entry_tags et
                            INNER JOIN filtered_entries fe ON fe.id = et.entry_id
                            WHERE et.tag_id = t.id
                        ) AS occurrenceCount,
                        CAST(NULL AS VARCHAR) AS categoryName,
                        CAST(NULL AS VARCHAR) AS colorHex,
                        CAST(NULL AS VARCHAR) AS quadrant,
                        CAST(NULL AS VARCHAR) AS glyph
                    FROM tags t
                    WHERE :nodeType = 'TAG' AND t.id = :nodeId AND t.user_id = :userId
                    """,
            nativeQuery = true
    )
    Optional<ConstellationNodeProjection> findNodeDetails(
            @Param("userId") UUID userId,
            @Param("nodeType") String nodeType,
            @Param("nodeId") UUID nodeId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("includeDrafts") boolean includeDrafts
    );

    @Query(
            value = """
                    WITH filtered_entries AS (
                        SELECT e.id
                        FROM entries e
                        WHERE e.user_id = :userId
                          AND (CAST(:startDate AS DATE) IS NULL OR e.occurred_at >= CAST(:startDate AS DATE))
                          AND (CAST(:endDate AS DATE) IS NULL OR e.occurred_at <= CAST(:endDate AS DATE))
                          AND (:includeDrafts = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    ),
                    all_nodes AS (
                        SELECT
                            s.id AS referenceId,
                            'SYMBOL' AS nodeType,
                            s.name AS label,
                            COUNT(DISTINCT es.entry_id) AS occurrenceCount,
                            sc.name AS categoryName,
                            CAST(NULL AS VARCHAR) AS colorHex,
                            CAST(NULL AS VARCHAR) AS quadrant,
                            CAST(NULL AS VARCHAR) AS glyph
                        FROM entry_symbols es
                        INNER JOIN filtered_entries fe ON fe.id = es.entry_id
                        INNER JOIN symbols s ON s.id = es.symbol_id AND s.user_id = :userId
                        INNER JOIN symbol_categories sc ON sc.id = s.category_id AND sc.user_id = :userId
                        GROUP BY s.id, s.name, sc.name
                        UNION ALL
                        SELECT
                            em.id AS referenceId,
                            'EMOTION' AS nodeType,
                            em.name AS label,
                            COUNT(DISTINCT ee.entry_id) AS occurrenceCount,
                            CAST(NULL AS VARCHAR) AS categoryName,
                            em.color_hex AS colorHex,
                            CAST(em.quadrant AS VARCHAR) AS quadrant,
                            em.glyph AS glyph
                        FROM entry_emotions ee
                        INNER JOIN filtered_entries fe ON fe.id = ee.entry_id
                        INNER JOIN emotions em ON em.id = ee.emotion_id AND em.user_id = :userId
                        GROUP BY em.id, em.name, em.color_hex, em.quadrant, em.glyph
                        UNION ALL
                        SELECT
                            t.id AS referenceId,
                            'TAG' AS nodeType,
                            t.name AS label,
                            COUNT(DISTINCT et.entry_id) AS occurrenceCount,
                            CAST(NULL AS VARCHAR) AS categoryName,
                            CAST(NULL AS VARCHAR) AS colorHex,
                            CAST(NULL AS VARCHAR) AS quadrant,
                            CAST(NULL AS VARCHAR) AS glyph
                        FROM entry_tags et
                        INNER JOIN filtered_entries fe ON fe.id = et.entry_id
                        INNER JOIN tags t ON t.id = et.tag_id AND t.user_id = :userId
                        GROUP BY t.id, t.name
                    )
                    SELECT *
                    FROM all_nodes
                    ORDER BY occurrenceCount DESC, LOWER(label) ASC, label ASC
                    LIMIT :limit
                    """,
            nativeQuery = true
    )
    List<ConstellationNodeProjection> findAvailableNodes(
            @Param("userId") UUID userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("includeDrafts") boolean includeDrafts,
            @Param("limit") int limit
    );

    @Query(
            value = """
                    WITH filtered_entries AS (
                        SELECT e.id
                        FROM entries e
                        WHERE e.user_id = :userId
                          AND (CAST(:startDate AS DATE) IS NULL OR e.occurred_at >= CAST(:startDate AS DATE))
                          AND (CAST(:endDate AS DATE) IS NULL OR e.occurred_at <= CAST(:endDate AS DATE))
                          AND (:includeDrafts = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    ),
                    entry_elements AS (
                        SELECT es.entry_id, 'SYMBOL' AS node_type, s.id AS node_id
                        FROM entry_symbols es
                        INNER JOIN filtered_entries fe ON fe.id = es.entry_id
                        INNER JOIN symbols s ON s.id = es.symbol_id AND s.user_id = :userId
                        UNION ALL
                        SELECT ee.entry_id, 'EMOTION' AS node_type, em.id AS node_id
                        FROM entry_emotions ee
                        INNER JOIN filtered_entries fe ON fe.id = ee.entry_id
                        INNER JOIN emotions em ON em.id = ee.emotion_id AND em.user_id = :userId
                        UNION ALL
                        SELECT et.entry_id, 'TAG' AS node_type, t.id AS node_id
                        FROM entry_tags et
                        INNER JOIN filtered_entries fe ON fe.id = et.entry_id
                        INNER JOIN tags t ON t.id = et.tag_id AND t.user_id = :userId
                    ),
                    node_occurrences AS (
                        SELECT node_type, node_id, COUNT(DISTINCT entry_id) AS occurrence_count
                        FROM entry_elements
                        GROUP BY node_type, node_id
                    ),
                    center_entries AS (
                        SELECT DISTINCT entry_id
                        FROM entry_elements
                        WHERE node_type = :centerType AND node_id = :centerId
                    ),
                    degree_one AS (
                        SELECT
                            ee.node_type,
                            ee.node_id,
                            COUNT(DISTINCT ee.entry_id) AS connection_weight
                        FROM entry_elements ee
                        INNER JOIN center_entries ce ON ce.entry_id = ee.entry_id
                        WHERE NOT (ee.node_type = :centerType AND ee.node_id = :centerId)
                        GROUP BY ee.node_type, ee.node_id
                        HAVING COUNT(DISTINCT ee.entry_id) >= :minFrequency
                        ORDER BY connection_weight DESC, ee.node_type ASC, ee.node_id ASC
                        LIMIT :limit
                    ),
                    degree_two_pairs AS (
                        SELECT
                            ee_neighbor.node_type AS d1_type,
                            ee_neighbor.node_id AS d1_id,
                            ee_second.node_type AS d2_type,
                            ee_second.node_id AS d2_id,
                            COUNT(DISTINCT ee_second.entry_id) AS pair_weight
                        FROM entry_elements ee_neighbor
                        INNER JOIN degree_one d1
                            ON d1.node_type = ee_neighbor.node_type
                           AND d1.node_id = ee_neighbor.node_id
                        INNER JOIN entry_elements ee_second
                            ON ee_second.entry_id = ee_neighbor.entry_id
                        WHERE :depth = 2
                          AND NOT (ee_second.node_type = :centerType AND ee_second.node_id = :centerId)
                          AND NOT EXISTS (
                              SELECT 1
                              FROM degree_one existing_d1
                              WHERE existing_d1.node_type = ee_second.node_type
                                AND existing_d1.node_id = ee_second.node_id
                          )
                        GROUP BY ee_neighbor.node_type, ee_neighbor.node_id, ee_second.node_type, ee_second.node_id
                        HAVING COUNT(DISTINCT ee_second.entry_id) >= :minFrequency
                    ),
                    degree_two AS (
                        SELECT
                            d2_type AS node_type,
                            d2_id AS node_id,
                            MAX(pair_weight) AS connection_weight
                        FROM degree_two_pairs
                        GROUP BY d2_type, d2_id
                        ORDER BY connection_weight DESC, d2_type ASC, d2_id ASC
                        LIMIT :limit
                    ),
                    combined_neighbors AS (
                        SELECT node_type, node_id, 1 AS degree, connection_weight FROM degree_one
                        UNION ALL
                        SELECT node_type, node_id, 2 AS degree, connection_weight FROM degree_two
                    ),
                    enriched_neighbors AS (
                        SELECT
                            cn.node_id AS referenceId,
                            cn.node_type AS nodeType,
                            COALESCE(s.name, em.name, t.name) AS label,
                            COALESCE(no.occurrence_count, 0) AS occurrenceCount,
                            sc.name AS categoryName,
                            em.color_hex AS colorHex,
                            CAST(em.quadrant AS VARCHAR) AS quadrant,
                            em.glyph AS glyph,
                            cn.degree AS degree,
                            cn.connection_weight AS connectionWeight
                        FROM combined_neighbors cn
                        LEFT JOIN node_occurrences no
                            ON no.node_type = cn.node_type AND no.node_id = cn.node_id
                        LEFT JOIN symbols s
                            ON cn.node_type = 'SYMBOL' AND s.id = cn.node_id AND s.user_id = :userId
                        LEFT JOIN symbol_categories sc
                            ON s.category_id = sc.id AND sc.user_id = :userId
                        LEFT JOIN emotions em
                            ON cn.node_type = 'EMOTION' AND em.id = cn.node_id AND em.user_id = :userId
                        LEFT JOIN tags t
                            ON cn.node_type = 'TAG' AND t.id = cn.node_id AND t.user_id = :userId
                    )
                    SELECT *
                    FROM enriched_neighbors
                    ORDER BY degree ASC, connectionWeight DESC, LOWER(label) ASC, label ASC
                    """,
            nativeQuery = true
    )
    List<ConstellationNeighborProjection> findEgoNeighbors(
            @Param("userId") UUID userId,
            @Param("centerType") String centerType,
            @Param("centerId") UUID centerId,
            @Param("depth") int depth,
            @Param("minFrequency") int minFrequency,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("includeDrafts") boolean includeDrafts,
            @Param("limit") int limit
    );

    @Query(
            value = """
                    WITH filtered_entries AS (
                        SELECT e.id
                        FROM entries e
                        WHERE e.user_id = :userId
                          AND (CAST(:startDate AS DATE) IS NULL OR e.occurred_at >= CAST(:startDate AS DATE))
                          AND (CAST(:endDate AS DATE) IS NULL OR e.occurred_at <= CAST(:endDate AS DATE))
                          AND (:includeDrafts = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                    ),
                    entry_elements AS (
                        SELECT es.entry_id, 'SYMBOL' AS node_type, s.id AS node_id
                        FROM entry_symbols es
                        INNER JOIN filtered_entries fe ON fe.id = es.entry_id
                        INNER JOIN symbols s ON s.id = es.symbol_id AND s.user_id = :userId
                        WHERE s.id IN (:nodeIds)
                        UNION ALL
                        SELECT ee.entry_id, 'EMOTION' AS node_type, em.id AS node_id
                        FROM entry_emotions ee
                        INNER JOIN filtered_entries fe ON fe.id = ee.entry_id
                        INNER JOIN emotions em ON em.id = ee.emotion_id AND em.user_id = :userId
                        WHERE em.id IN (:nodeIds)
                        UNION ALL
                        SELECT et.entry_id, 'TAG' AS node_type, t.id AS node_id
                        FROM entry_tags et
                        INNER JOIN filtered_entries fe ON fe.id = et.entry_id
                        INNER JOIN tags t ON t.id = et.tag_id AND t.user_id = :userId
                        WHERE t.id IN (:nodeIds)
                    )
                    SELECT
                        a.node_id AS sourceNodeId,
                        a.node_type AS sourceType,
                        b.node_id AS targetNodeId,
                        b.node_type AS targetType,
                        COUNT(DISTINCT a.entry_id) AS sharedEntriesCount,
                        CASE
                            WHEN (a.node_type = :centerType AND a.node_id = :centerId)
                              OR (b.node_type = :centerType AND b.node_id = :centerId)
                            THEN 1
                            ELSE 2
                        END AS degree
                    FROM entry_elements a
                    INNER JOIN entry_elements b
                        ON a.entry_id = b.entry_id
                       AND (a.node_type || ':' || CAST(a.node_id AS TEXT))
                           < (b.node_type || ':' || CAST(b.node_id AS TEXT))
                    GROUP BY a.node_id, a.node_type, b.node_id, b.node_type
                    HAVING COUNT(DISTINCT a.entry_id) >= :minFrequency
                    ORDER BY sharedEntriesCount DESC, degree ASC, a.node_id ASC, b.node_id ASC
                    """,
            nativeQuery = true
    )
    List<ConstellationEdgeProjection> findEgoEdges(
            @Param("userId") UUID userId,
            @Param("centerType") String centerType,
            @Param("centerId") UUID centerId,
            @Param("minFrequency") int minFrequency,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("includeDrafts") boolean includeDrafts,
            @Param("nodeIds") Collection<UUID> nodeIds
    );

    @Query(
            value = """
                    SELECT e.*
                    FROM entries e
                    WHERE e.user_id = :userId
                      AND (CAST(:startDate AS DATE) IS NULL OR e.occurred_at >= CAST(:startDate AS DATE))
                      AND (CAST(:endDate AS DATE) IS NULL OR e.occurred_at <= CAST(:endDate AS DATE))
                      AND (:includeDrafts = true OR e.entry_status = CAST('PUBLISHED' AS entry_status))
                      AND (
                          (:nodeType = 'SYMBOL' AND EXISTS (
                              SELECT 1 FROM entry_symbols es
                              INNER JOIN symbols s ON s.id = es.symbol_id AND s.user_id = :userId
                              WHERE es.entry_id = e.id AND es.symbol_id = :nodeId
                          ))
                          OR (:nodeType = 'EMOTION' AND EXISTS (
                              SELECT 1 FROM entry_emotions ee
                              INNER JOIN emotions em ON em.id = ee.emotion_id AND em.user_id = :userId
                              WHERE ee.entry_id = e.id AND ee.emotion_id = :nodeId
                          ))
                          OR (:nodeType = 'TAG' AND EXISTS (
                              SELECT 1 FROM entry_tags et
                              INNER JOIN tags t ON t.id = et.tag_id AND t.user_id = :userId
                              WHERE et.entry_id = e.id AND et.tag_id = :nodeId
                          ))
                      )
                      AND (
                          CAST(:connectedNodeId AS UUID) IS NULL
                          OR (:connectedNodeType = 'SYMBOL' AND EXISTS (
                              SELECT 1 FROM entry_symbols es
                              INNER JOIN symbols s ON s.id = es.symbol_id AND s.user_id = :userId
                              WHERE es.entry_id = e.id AND es.symbol_id = CAST(:connectedNodeId AS UUID)
                          ))
                          OR (:connectedNodeType = 'EMOTION' AND EXISTS (
                              SELECT 1 FROM entry_emotions ee
                              INNER JOIN emotions em ON em.id = ee.emotion_id AND em.user_id = :userId
                              WHERE ee.entry_id = e.id AND ee.emotion_id = CAST(:connectedNodeId AS UUID)
                          ))
                          OR (:connectedNodeType = 'TAG' AND EXISTS (
                              SELECT 1 FROM entry_tags et
                              INNER JOIN tags t ON t.id = et.tag_id AND t.user_id = :userId
                              WHERE et.entry_id = e.id AND et.tag_id = CAST(:connectedNodeId AS UUID)
                          ))
                      )
                    ORDER BY e.occurred_at DESC, e.created_at DESC
                    LIMIT :limit
                    """,
            nativeQuery = true
    )
    List<Entry> findLinkedEntries(
            @Param("userId") UUID userId,
            @Param("nodeType") String nodeType,
            @Param("nodeId") UUID nodeId,
            @Param("connectedNodeType") String connectedNodeType,
            @Param("connectedNodeId") UUID connectedNodeId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("includeDrafts") boolean includeDrafts,
            @Param("limit") int limit
    );
}
