package com.oneiros.symbolcategory;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SymbolCategoryRepository extends JpaRepository<SymbolCategory, UUID> {

    @Query(
            value = """
                    SELECT * FROM symbol_categories
                    WHERE user_id = :userId
                    ORDER BY LOWER(name) ASC, name ASC
                    """,
            nativeQuery = true
    )
    List<SymbolCategory> findAllByUserId(@Param("userId") UUID userId);

    @Query(
            value = """
                    SELECT sc.*
                    FROM symbol_categories sc
                    WHERE sc.user_id = :userId
                      AND (
                          CAST(:#{#filter.name()} AS TEXT) IS NULL
                          OR LOWER(sc.name) LIKE LOWER(CONCAT('%', CAST(:#{#filter.name()} AS TEXT), '%'))
                      )
                    """,
            countQuery = """
                    SELECT COUNT(*)
                    FROM symbol_categories sc
                    WHERE sc.user_id = :userId
                      AND (
                          CAST(:#{#filter.name()} AS TEXT) IS NULL
                          OR LOWER(sc.name) LIKE LOWER(CONCAT('%', CAST(:#{#filter.name()} AS TEXT), '%'))
                      )
                    """,
            nativeQuery = true
    )
    Page<SymbolCategory> searchByUserId(
            @Param("userId") UUID userId,
            @Param("filter") SymbolCategoryFilter filter,
            Pageable pageable
    );

    @Query(
            value = """
                    SELECT * FROM symbol_categories
                    WHERE id = :id AND user_id = :userId
                    """,
            nativeQuery = true
    )
    Optional<SymbolCategory> findByIdAndUserId(@Param("id") UUID id, @Param("userId") UUID userId);

    @Query(
            value = """
                    SELECT EXISTS(
                        SELECT 1 FROM symbol_categories
                        WHERE user_id = :userId AND LOWER(name) = LOWER(:name)
                    )
                    """,
            nativeQuery = true
    )
    boolean existsByUserIdAndNameIgnoreCase(@Param("userId") UUID userId, @Param("name") String name);

    @Query(
            value = """
                    SELECT EXISTS(
                        SELECT 1 FROM symbol_categories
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
                    UPDATE symbol_categories
                    SET name = :name,
                        description = :description
                    WHERE id = :id AND user_id = :userId
                    """,
            nativeQuery = true
    )
    int updateByIdAndUserId(
            @Param("id") UUID id,
            @Param("userId") UUID userId,
            @Param("name") String name,
            @Param("description") String description
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(
            value = """
                    DELETE FROM symbol_categories
                    WHERE id = :id AND user_id = :userId
                    """,
            nativeQuery = true
    )
    int deleteByIdAndUserId(@Param("id") UUID id, @Param("userId") UUID userId);
}
