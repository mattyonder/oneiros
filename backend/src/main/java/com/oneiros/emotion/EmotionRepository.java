package com.oneiros.emotion;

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

public interface EmotionRepository extends JpaRepository<Emotion, UUID> {

    @Query(
            value = """
                    SELECT * FROM emotions
                    WHERE user_id = :userId
                    ORDER BY LOWER(name) ASC, name ASC
                    """,
            nativeQuery = true
    )
    List<Emotion> findAllByUserId(@Param("userId") UUID userId);

    @Query(
            value = """
                    SELECT em.*
                    FROM emotions em
                    WHERE em.user_id = :userId
                      AND (
                          CAST(:#{#filter.name()} AS TEXT) IS NULL
                          OR LOWER(em.name) LIKE LOWER(CONCAT('%', CAST(:#{#filter.name()} AS TEXT), '%'))
                      )
                      AND (
                          CAST(:#{#filter.quadrant()?.name()} AS VARCHAR) IS NULL
                          OR em.quadrant = CAST(:#{#filter.quadrant()?.name()} AS emotion_quadrant)
                      )
                    """,
            countQuery = """
                    SELECT COUNT(*)
                    FROM emotions em
                    WHERE em.user_id = :userId
                      AND (
                          CAST(:#{#filter.name()} AS TEXT) IS NULL
                          OR LOWER(em.name) LIKE LOWER(CONCAT('%', CAST(:#{#filter.name()} AS TEXT), '%'))
                      )
                      AND (
                          CAST(:#{#filter.quadrant()?.name()} AS VARCHAR) IS NULL
                          OR em.quadrant = CAST(:#{#filter.quadrant()?.name()} AS emotion_quadrant)
                      )
                    """,
            nativeQuery = true
    )
    Page<Emotion> searchByUserId(
            @Param("userId") UUID userId,
            @Param("filter") EmotionFilter filter,
            Pageable pageable
    );

    @Query(
            value = """
                    SELECT * FROM emotions
                    WHERE id = :id AND user_id = :userId
                    """,
            nativeQuery = true
    )
    Optional<Emotion> findByIdAndUserId(@Param("id") UUID id, @Param("userId") UUID userId);

    @Query(
            value = """
                    SELECT EXISTS(
                        SELECT 1 FROM emotions
                        WHERE user_id = :userId AND LOWER(name) = LOWER(:name)
                    )
                    """,
            nativeQuery = true
    )
    boolean existsByUserIdAndNameIgnoreCase(@Param("userId") UUID userId, @Param("name") String name);

    @Query(
            value = """
                    SELECT EXISTS(
                        SELECT 1 FROM emotions
                        WHERE user_id = :userId AND LOWER(name) = LOWER(:name) AND id <> :id
                    )
                    """,
            nativeQuery = true
    )
    boolean existsByUserIdAndNameIgnoreCaseAndIdNot(
            @Param("userId") UUID userId,
            @Param("name") String name,
            @Param("id") UUID id
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(
            value = """
                    UPDATE emotions
                    SET name = :name,
                        color_hex = :colorHex,
                        quadrant = CAST(:quadrant AS emotion_quadrant),
                        glyph = :glyph
                    WHERE id = :id AND user_id = :userId
                    """,
            nativeQuery = true
    )
    int updateByIdAndUserId(
            @Param("id") UUID id,
            @Param("userId") UUID userId,
            @Param("name") String name,
            @Param("colorHex") String colorHex,
            @Param("quadrant") String quadrant,
            @Param("glyph") String glyph
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(
            value = """
                    DELETE FROM emotions
                    WHERE id = :id AND user_id = :userId
                    """,
            nativeQuery = true
    )
    int deleteByIdAndUserId(@Param("id") UUID id, @Param("userId") UUID userId);

    @Query(
            value = """
                    SELECT * FROM emotions
                    WHERE user_id = :userId AND id IN (:ids)
                    ORDER BY LOWER(name) ASC, name ASC
                    """,
            nativeQuery = true
    )
    List<Emotion> findAllByUserIdAndIdIn(
            @Param("userId") UUID userId,
            @Param("ids") Collection<UUID> ids
    );

    @Query(
            value = """
                    SELECT em.* FROM emotions em
                    INNER JOIN entry_emotions ee ON ee.emotion_id = em.id
                    INNER JOIN entries e ON e.id = ee.entry_id
                    WHERE ee.entry_id = :entryId AND e.user_id = :userId AND em.user_id = :userId
                    ORDER BY LOWER(em.name) ASC, em.name ASC
                    """,
            nativeQuery = true
    )
    List<Emotion> findAllByEntryIdAndUserId(
            @Param("entryId") UUID entryId,
            @Param("userId") UUID userId
    );
}
