package com.oneiros.entry;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "entries")
@Getter
@Setter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class Entry {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "title", nullable = false, length = 200)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(name = "entry_type", nullable = false, length = 20)
    private EntryType entryType;

    @Enumerated(EnumType.STRING)
    @Column(name = "dream_subtype", length = 20)
    private DreamSubtype dreamSubtype;

    @JdbcTypeCode(SqlTypes.SMALLINT)
    @Column(name = "clarity_level")
    private Integer clarityLevel;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "language", nullable = false, length = 2)
    private EntryLanguage language = EntryLanguage.PT;

    @Column(name = "occurred_at", nullable = false)
    private LocalDate occurredAt;

    @Column(name = "raw_narrative", nullable = false, columnDefinition = "text")
    private String rawNarrative;

    @Column(name = "free_associations", columnDefinition = "text")
    private String freeAssociations;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    void onPrePersist() {
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        if (this.language == null) {
            this.language = EntryLanguage.PT;
        }
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    void onPreUpdate() {
        this.updatedAt = OffsetDateTime.now(ZoneOffset.UTC);
    }

    public void updateDetails(
            String title,
            EntryType entryType,
            DreamSubtype dreamSubtype,
            Integer clarityLevel,
            EntryLanguage language,
            LocalDate occurredAt,
            String rawNarrative,
            String freeAssociations
    ) {
        this.title = title;
        this.entryType = entryType;
        this.dreamSubtype = dreamSubtype;
        this.clarityLevel = clarityLevel;
        this.language = language;
        this.occurredAt = occurredAt;
        this.rawNarrative = rawNarrative;
        this.freeAssociations = freeAssociations;
    }

    public void updateFreeAssociations(String freeAssociations) {
        this.freeAssociations = freeAssociations;
    }
}
