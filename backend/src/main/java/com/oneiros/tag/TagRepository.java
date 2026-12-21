package com.oneiros.tag;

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

public interface TagRepository extends JpaRepository<Tag, UUID> {

    @Query(
            value = """
                    SELECT * FROM tags
                    WHERE user_id = :userId
                    ORDER BY LOWER(name) ASC, name ASC
                    """,
            nativeQuery = true
    )
    List<Tag> findAllByUserId(@Param("userId") UUID userId);

    @Query(
            value = """
                    SELECT t.*
                    FROM tags t
                    WHERE t.user_id = :userId
                      AND (
                          CAST(:#{#filter.name()} AS TEXT) IS NULL
                          OR LOWER(t.name) LIKE LOWER(CONCAT('%', CAST(:#{#filter.name()} AS TEXT), '%'))
                      )
                    """,
            countQuery = """
                    SELECT COUNT(*)
                    FROM tags t
                    WHERE t.user_id = :userId
                      AND (
                          CAST(:#{#filter.name()} AS TEXT) IS NULL
                          OR LOWER(t.name) LIKE LOWER(CONCAT('%', CAST(:#{#filter.name()} AS TEXT), '%'))
                      )
                    """,
            nativeQuery = true
    )
    Page<Tag> searchByUserId(
            @Param("userId") UUID userId,
            @Param("filter") TagFilter filter,
            Pageable pageable
    );

    @Query(
            value = """
                    SELECT * FROM tags
                    WHERE id = :id AND user_id = :userId
                    """,
            nativeQuery = true
    )
    Optional<Tag> findByIdAndUserId(@Param("id") UUID id, @Param("userId") UUID userId);

    @Query(
            value = """
                    SELECT EXISTS(
                        SELECT 1 FROM tags
                        WHERE user_id = :userId AND LOWER(name) = LOWER(:name)
                    )
                    """,
            nativeQuery = true
    )
    boolean existsByUserIdAndNameIgnoreCase(@Param("userId") UUID userId, @Param("name") String name);

    @Query(
            value = """
                    SELECT EXISTS(
                        SELECT 1 FROM tags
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
                    UPDATE tags
                    SET name = :name
                    WHERE id = :id AND user_id = :userId
                    """,
            nativeQuery = true
    )
    int updateByIdAndUserId(
            @Param("id") UUID id,
            @Param("userId") UUID userId,
            @Param("name") String name
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(
            value = """
                    DELETE FROM tags
                    WHERE id = :id AND user_id = :userId
                    """,
            nativeQuery = true
    )
    int deleteByIdAndUserId(@Param("id") UUID id, @Param("userId") UUID userId);

    @Query(
            value = """
                    SELECT * FROM tags
                    WHERE user_id = :userId AND id IN (:ids)
                    ORDER BY LOWER(name) ASC, name ASC
                    """,
            nativeQuery = true
    )
    List<Tag> findAllByUserIdAndIdIn(
            @Param("userId") UUID userId,
            @Param("ids") Collection<UUID> ids
    );

    @Query(
            value = """
                    SELECT t.* FROM tags t
                    INNER JOIN entry_tags et ON et.tag_id = t.id
                    INNER JOIN entries e ON e.id = et.entry_id
                    WHERE et.entry_id = :entryId AND e.user_id = :userId AND t.user_id = :userId
                    ORDER BY LOWER(t.name) ASC, t.name ASC
                    """,
            nativeQuery = true
    )
    List<Tag> findAllByEntryIdAndUserId(
            @Param("entryId") UUID entryId,
            @Param("userId") UUID userId
    );
}
