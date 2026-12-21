package com.oneiros.symbol;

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

public interface SymbolRepository extends JpaRepository<Symbol, UUID> {

    @Query(
            value = """
                    SELECT * FROM symbols
                    WHERE user_id = :userId
                    ORDER BY LOWER(name) ASC, name ASC
                    """,
            nativeQuery = true
    )
    List<Symbol> findAllByUserId(@Param("userId") UUID userId);

    @Query(
            value = """
                    SELECT s.*
                    FROM symbols s
                    WHERE s.user_id = :userId
                      AND (
                          CAST(:#{#filter.name()} AS TEXT) IS NULL
                          OR LOWER(s.name) LIKE LOWER(CONCAT('%', CAST(:#{#filter.name()} AS TEXT), '%'))
                      )
                      AND (
                          CAST(:#{#filter.categoryId()} AS UUID) IS NULL
                          OR s.category_id = CAST(:#{#filter.categoryId()} AS UUID)
                      )
                    """,
            countQuery = """
                    SELECT COUNT(*)
                    FROM symbols s
                    WHERE s.user_id = :userId
                      AND (
                          CAST(:#{#filter.name()} AS TEXT) IS NULL
                          OR LOWER(s.name) LIKE LOWER(CONCAT('%', CAST(:#{#filter.name()} AS TEXT), '%'))
                      )
                      AND (
                          CAST(:#{#filter.categoryId()} AS UUID) IS NULL
                          OR s.category_id = CAST(:#{#filter.categoryId()} AS UUID)
                      )
                    """,
            nativeQuery = true
    )
    Page<Symbol> searchByUserId(
            @Param("userId") UUID userId,
            @Param("filter") SymbolFilter filter,
            Pageable pageable
    );

    @Query(
            value = """
                    SELECT * FROM symbols
                    WHERE id = :id AND user_id = :userId
                    """,
            nativeQuery = true
    )
    Optional<Symbol> findByIdAndUserId(@Param("id") UUID id, @Param("userId") UUID userId);

    @Query(
            value = """
                    SELECT EXISTS(
                        SELECT 1 FROM symbols
                        WHERE user_id = :userId AND LOWER(name) = LOWER(:name)
                    )
                    """,
            nativeQuery = true
    )
    boolean existsByUserIdAndNameIgnoreCase(@Param("userId") UUID userId, @Param("name") String name);

    @Query(
            value = """
                    SELECT EXISTS(
                        SELECT 1 FROM symbols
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

    @Query(
            value = """
                    SELECT EXISTS(
                        SELECT 1 FROM symbols
                        WHERE category_id = :categoryId AND user_id = :userId
                    )
                    """,
            nativeQuery = true
    )
    boolean existsByCategoryIdAndUserId(
            @Param("categoryId") UUID categoryId,
            @Param("userId") UUID userId
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(
            value = """
                    UPDATE symbols
                    SET category_id = :categoryId,
                        name = :name,
                        personal_notes = :personalNotes,
                        updated_at = now()
                    WHERE id = :id AND user_id = :userId
                    """,
            nativeQuery = true
    )
    int updateByIdAndUserId(
            @Param("id") UUID id,
            @Param("userId") UUID userId,
            @Param("categoryId") UUID categoryId,
            @Param("name") String name,
            @Param("personalNotes") String personalNotes
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(
            value = """
                    DELETE FROM symbols
                    WHERE id = :id AND user_id = :userId
                    """,
            nativeQuery = true
    )
    int deleteByIdAndUserId(@Param("id") UUID id, @Param("userId") UUID userId);

    @Query(
            value = """
                    SELECT * FROM symbols
                    WHERE user_id = :userId AND id IN (:ids)
                    ORDER BY LOWER(name) ASC, name ASC
                    """,
            nativeQuery = true
    )
    List<Symbol> findAllByUserIdAndIdIn(
            @Param("userId") UUID userId,
            @Param("ids") Collection<UUID> ids
    );

    @Query(
            value = """
                    SELECT s.* FROM symbols s
                    INNER JOIN entry_symbols es ON es.symbol_id = s.id
                    INNER JOIN entries e ON e.id = es.entry_id
                    WHERE es.entry_id = :entryId AND e.user_id = :userId AND s.user_id = :userId
                    ORDER BY LOWER(s.name) ASC, s.name ASC
                    """,
            nativeQuery = true
    )
    List<Symbol> findAllByEntryIdAndUserId(
            @Param("entryId") UUID entryId,
            @Param("userId") UUID userId
    );
}
