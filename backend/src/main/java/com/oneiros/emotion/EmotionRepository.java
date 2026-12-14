package com.oneiros.emotion;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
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
                        color_hex = :colorHex
                    WHERE id = :id AND user_id = :userId
                    """,
            nativeQuery = true
    )
    int updateByIdAndUserId(
            @Param("id") UUID id,
            @Param("userId") UUID userId,
            @Param("name") String name,
            @Param("colorHex") String colorHex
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
}
