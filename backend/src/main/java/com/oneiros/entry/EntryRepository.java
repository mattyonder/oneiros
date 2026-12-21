package com.oneiros.entry;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EntryRepository extends JpaRepository<Entry, UUID> {

    @Query(
            value = """
                    SELECT e.*
                    FROM entries e
                    WHERE e.user_id = :userId
                      AND (
                          CAST(:#{#filter.query()} AS TEXT) IS NULL
                          OR e.search_vector @@ plainto_tsquery('simple', CAST(:#{#filter.query()} AS TEXT))
                      )
                      AND (CAST(:#{#filter.entryType()?.name()} AS VARCHAR) IS NULL OR e.entry_type = CAST(:#{#filter.entryType()?.name()} AS VARCHAR))
                      AND (CAST(:#{#filter.dreamSubtype()?.name()} AS VARCHAR) IS NULL OR e.dream_subtype = CAST(:#{#filter.dreamSubtype()?.name()} AS VARCHAR))
                      AND (
                          CAST(:#{#filter.symbolId()} AS UUID) IS NULL
                          OR EXISTS (
                              SELECT 1
                              FROM entry_symbols es
                              INNER JOIN symbols s ON s.id = es.symbol_id
                              WHERE es.entry_id = e.id
                                AND es.symbol_id = CAST(:#{#filter.symbolId()} AS UUID)
                                AND s.user_id = :userId
                          )
                      )
                      AND (
                          CAST(:#{#filter.categoryId()} AS UUID) IS NULL
                          OR EXISTS (
                              SELECT 1
                              FROM entry_symbols es
                              INNER JOIN symbols s ON s.id = es.symbol_id
                              WHERE es.entry_id = e.id
                                AND s.category_id = CAST(:#{#filter.categoryId()} AS UUID)
                                AND s.user_id = :userId
                          )
                      )
                      AND (
                          CAST(:#{#filter.emotionId()} AS UUID) IS NULL
                          OR EXISTS (
                              SELECT 1
                              FROM entry_emotions ee
                              INNER JOIN emotions em ON em.id = ee.emotion_id
                              WHERE ee.entry_id = e.id
                                AND ee.emotion_id = CAST(:#{#filter.emotionId()} AS UUID)
                                AND em.user_id = :userId
                          )
                      )
                      AND (
                          CAST(:#{#filter.tagId()} AS UUID) IS NULL
                          OR EXISTS (
                              SELECT 1
                              FROM entry_tags et
                              INNER JOIN tags t ON t.id = et.tag_id
                              WHERE et.entry_id = e.id
                                AND et.tag_id = CAST(:#{#filter.tagId()} AS UUID)
                                AND t.user_id = :userId
                          )
                      )
                      AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                      AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                      AND (
                          CAST(:#{#filter.status()?.name()} AS VARCHAR) IS NULL
                          OR e.entry_status = CAST(:#{#filter.status()?.name()} AS entry_status)
                      )
                    """,
            countQuery = """
                    SELECT COUNT(*)
                    FROM entries e
                    WHERE e.user_id = :userId
                      AND (
                          CAST(:#{#filter.query()} AS TEXT) IS NULL
                          OR e.search_vector @@ plainto_tsquery('simple', CAST(:#{#filter.query()} AS TEXT))
                      )
                      AND (CAST(:#{#filter.entryType()?.name()} AS VARCHAR) IS NULL OR e.entry_type = CAST(:#{#filter.entryType()?.name()} AS VARCHAR))
                      AND (CAST(:#{#filter.dreamSubtype()?.name()} AS VARCHAR) IS NULL OR e.dream_subtype = CAST(:#{#filter.dreamSubtype()?.name()} AS VARCHAR))
                      AND (
                          CAST(:#{#filter.symbolId()} AS UUID) IS NULL
                          OR EXISTS (
                              SELECT 1
                              FROM entry_symbols es
                              INNER JOIN symbols s ON s.id = es.symbol_id
                              WHERE es.entry_id = e.id
                                AND es.symbol_id = CAST(:#{#filter.symbolId()} AS UUID)
                                AND s.user_id = :userId
                          )
                      )
                      AND (
                          CAST(:#{#filter.categoryId()} AS UUID) IS NULL
                          OR EXISTS (
                              SELECT 1
                              FROM entry_symbols es
                              INNER JOIN symbols s ON s.id = es.symbol_id
                              WHERE es.entry_id = e.id
                                AND s.category_id = CAST(:#{#filter.categoryId()} AS UUID)
                                AND s.user_id = :userId
                          )
                      )
                      AND (
                          CAST(:#{#filter.emotionId()} AS UUID) IS NULL
                          OR EXISTS (
                              SELECT 1
                              FROM entry_emotions ee
                              INNER JOIN emotions em ON em.id = ee.emotion_id
                              WHERE ee.entry_id = e.id
                                AND ee.emotion_id = CAST(:#{#filter.emotionId()} AS UUID)
                                AND em.user_id = :userId
                          )
                      )
                      AND (
                          CAST(:#{#filter.tagId()} AS UUID) IS NULL
                          OR EXISTS (
                              SELECT 1
                              FROM entry_tags et
                              INNER JOIN tags t ON t.id = et.tag_id
                              WHERE et.entry_id = e.id
                                AND et.tag_id = CAST(:#{#filter.tagId()} AS UUID)
                                AND t.user_id = :userId
                          )
                      )
                      AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                      AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                      AND (
                          CAST(:#{#filter.status()?.name()} AS VARCHAR) IS NULL
                          OR e.entry_status = CAST(:#{#filter.status()?.name()} AS entry_status)
                      )
                    """,
            nativeQuery = true
    )
    Page<Entry> searchByUserId(
            @Param("userId") UUID userId,
            @Param("filter") EntryFilter filter,
            Pageable pageable
    );

    @Query(
            value = """
                    SELECT e.*
                    FROM entries e
                    WHERE e.user_id = :userId
                      AND (
                          CAST(:#{#filter.query()} AS TEXT) IS NULL
                          OR e.search_vector @@ plainto_tsquery('simple', CAST(:#{#filter.query()} AS TEXT))
                      )
                      AND (CAST(:#{#filter.entryType()?.name()} AS VARCHAR) IS NULL OR e.entry_type = CAST(:#{#filter.entryType()?.name()} AS VARCHAR))
                      AND (CAST(:#{#filter.dreamSubtype()?.name()} AS VARCHAR) IS NULL OR e.dream_subtype = CAST(:#{#filter.dreamSubtype()?.name()} AS VARCHAR))
                      AND (
                          CAST(:#{#filter.symbolId()} AS UUID) IS NULL
                          OR EXISTS (
                              SELECT 1
                              FROM entry_symbols es
                              INNER JOIN symbols s ON s.id = es.symbol_id
                              WHERE es.entry_id = e.id
                                AND es.symbol_id = CAST(:#{#filter.symbolId()} AS UUID)
                                AND s.user_id = :userId
                          )
                      )
                      AND (
                          CAST(:#{#filter.categoryId()} AS UUID) IS NULL
                          OR EXISTS (
                              SELECT 1
                              FROM entry_symbols es
                              INNER JOIN symbols s ON s.id = es.symbol_id
                              WHERE es.entry_id = e.id
                                AND s.category_id = CAST(:#{#filter.categoryId()} AS UUID)
                                AND s.user_id = :userId
                          )
                      )
                      AND (
                          CAST(:#{#filter.emotionId()} AS UUID) IS NULL
                          OR EXISTS (
                              SELECT 1
                              FROM entry_emotions ee
                              INNER JOIN emotions em ON em.id = ee.emotion_id
                              WHERE ee.entry_id = e.id
                                AND ee.emotion_id = CAST(:#{#filter.emotionId()} AS UUID)
                                AND em.user_id = :userId
                          )
                      )
                      AND (
                          CAST(:#{#filter.tagId()} AS UUID) IS NULL
                          OR EXISTS (
                              SELECT 1
                              FROM entry_tags et
                              INNER JOIN tags t ON t.id = et.tag_id
                              WHERE et.entry_id = e.id
                                AND et.tag_id = CAST(:#{#filter.tagId()} AS UUID)
                                AND t.user_id = :userId
                          )
                      )
                      AND (CAST(:#{#filter.startDate()} AS DATE) IS NULL OR e.occurred_at >= CAST(:#{#filter.startDate()} AS DATE))
                      AND (CAST(:#{#filter.endDate()} AS DATE) IS NULL OR e.occurred_at <= CAST(:#{#filter.endDate()} AS DATE))
                      AND (
                          CAST(:#{#filter.status()?.name()} AS VARCHAR) IS NULL
                          OR e.entry_status = CAST(:#{#filter.status()?.name()} AS entry_status)
                      )
                    ORDER BY e.occurred_at DESC, e.created_at DESC
                    """,
            nativeQuery = true
    )
    List<Entry> findAllByUserIdAndFilter(
            @Param("userId") UUID userId,
            @Param("filter") EntryFilter filter
    );

    @Query(
            value = """
                    SELECT * FROM entries
                    WHERE id = :id AND user_id = :userId
                    """,
            nativeQuery = true
    )
    Optional<Entry> findByIdAndUserId(@Param("id") UUID id, @Param("userId") UUID userId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(
            value = """
                    UPDATE entries
                    SET title = :title,
                        entry_type = :entryType,
                        dream_subtype = :dreamSubtype,
                        clarity_level = CAST(:clarityLevel AS SMALLINT),
                        entry_status = CAST(:entryStatus AS entry_status),
                        occurred_at = :occurredAt,
                        raw_narrative = :rawNarrative,
                        free_associations = :freeAssociations,
                        version = version + 1,
                        updated_at = now()
                    WHERE id = :id AND user_id = :userId AND version = :expectedVersion
                    """,
            nativeQuery = true
    )
    int updateByIdAndUserId(
            @Param("id") UUID id,
            @Param("userId") UUID userId,
            @Param("title") String title,
            @Param("entryType") String entryType,
            @Param("dreamSubtype") String dreamSubtype,
            @Param("clarityLevel") Integer clarityLevel,
            @Param("entryStatus") String entryStatus,
            @Param("occurredAt") LocalDate occurredAt,
            @Param("rawNarrative") String rawNarrative,
            @Param("freeAssociations") String freeAssociations,
            @Param("expectedVersion") Long expectedVersion
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(
            value = """
                    UPDATE entries
                    SET free_associations = :freeAssociations,
                        version = version + 1,
                        updated_at = now()
                    WHERE id = :id AND user_id = :userId AND version = :expectedVersion
                    """,
            nativeQuery = true
    )
    int updateFreeAssociationsByIdAndUserId(
            @Param("id") UUID id,
            @Param("userId") UUID userId,
            @Param("freeAssociations") String freeAssociations,
            @Param("expectedVersion") Long expectedVersion
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(
            value = """
                    DELETE FROM entries
                    WHERE id = :id AND user_id = :userId
                    """,
            nativeQuery = true
    )
    int deleteByIdAndUserId(@Param("id") UUID id, @Param("userId") UUID userId);

    @Modifying(flushAutomatically = true)
    @Query(
            value = """
                    INSERT INTO entry_symbols (entry_id, symbol_id)
                    VALUES (:entryId, :symbolId)
                    ON CONFLICT (entry_id, symbol_id) DO NOTHING
                    """,
            nativeQuery = true
    )
    void insertEntrySymbol(@Param("entryId") UUID entryId, @Param("symbolId") UUID symbolId);

    @Modifying(flushAutomatically = true)
    @Query(
            value = """
                    INSERT INTO entry_emotions (entry_id, emotion_id)
                    VALUES (:entryId, :emotionId)
                    ON CONFLICT (entry_id, emotion_id) DO NOTHING
                    """,
            nativeQuery = true
    )
    void insertEntryEmotion(@Param("entryId") UUID entryId, @Param("emotionId") UUID emotionId);

    @Modifying(flushAutomatically = true)
    @Query(
            value = """
                    INSERT INTO entry_tags (entry_id, tag_id)
                    VALUES (:entryId, :tagId)
                    ON CONFLICT (entry_id, tag_id) DO NOTHING
                    """,
            nativeQuery = true
    )
    void insertEntryTag(@Param("entryId") UUID entryId, @Param("tagId") UUID tagId);

    @Modifying(flushAutomatically = true)
    @Query(
            value = """
                    DELETE FROM entry_symbols
                    WHERE entry_id = :entryId
                      AND EXISTS (SELECT 1 FROM entries WHERE id = :entryId AND user_id = :userId)
                    """,
            nativeQuery = true
    )
    void deleteEntrySymbolsByEntryIdAndUserId(@Param("entryId") UUID entryId, @Param("userId") UUID userId);

    @Modifying(flushAutomatically = true)
    @Query(
            value = """
                    DELETE FROM entry_emotions
                    WHERE entry_id = :entryId
                      AND EXISTS (SELECT 1 FROM entries WHERE id = :entryId AND user_id = :userId)
                    """,
            nativeQuery = true
    )
    void deleteEntryEmotionsByEntryIdAndUserId(@Param("entryId") UUID entryId, @Param("userId") UUID userId);

    @Modifying(flushAutomatically = true)
    @Query(
            value = """
                    DELETE FROM entry_tags
                    WHERE entry_id = :entryId
                      AND EXISTS (SELECT 1 FROM entries WHERE id = :entryId AND user_id = :userId)
                    """,
            nativeQuery = true
    )
    void deleteEntryTagsByEntryIdAndUserId(@Param("entryId") UUID entryId, @Param("userId") UUID userId);

    @Query(
            value = """
                    SELECT es.entry_id AS entryId, es.symbol_id AS targetId
                    FROM entry_symbols es
                    INNER JOIN entries e ON e.id = es.entry_id
                    WHERE e.user_id = :userId AND es.entry_id IN (:entryIds)
                    """,
            nativeQuery = true
    )
    List<EntryLinkProjection> findSymbolLinksByUserIdAndEntryIds(
            @Param("userId") UUID userId,
            @Param("entryIds") Collection<UUID> entryIds
    );

    @Query(
            value = """
                    SELECT ee.entry_id AS entryId, ee.emotion_id AS targetId
                    FROM entry_emotions ee
                    INNER JOIN entries e ON e.id = ee.entry_id
                    WHERE e.user_id = :userId AND ee.entry_id IN (:entryIds)
                    """,
            nativeQuery = true
    )
    List<EntryLinkProjection> findEmotionLinksByUserIdAndEntryIds(
            @Param("userId") UUID userId,
            @Param("entryIds") Collection<UUID> entryIds
    );

    @Query(
            value = """
                    SELECT et.entry_id AS entryId, et.tag_id AS targetId
                    FROM entry_tags et
                    INNER JOIN entries e ON e.id = et.entry_id
                    WHERE e.user_id = :userId AND et.entry_id IN (:entryIds)
                    """,
            nativeQuery = true
    )
    List<EntryLinkProjection> findTagLinksByUserIdAndEntryIds(
            @Param("userId") UUID userId,
            @Param("entryIds") Collection<UUID> entryIds
    );
}
