package com.oneiros.export;

import com.oneiros.emotion.Emotion;
import com.oneiros.emotion.EmotionQuadrant;
import com.oneiros.entry.DreamSubtype;
import com.oneiros.entry.Entry;
import com.oneiros.entry.EntryStatus;
import com.oneiros.entry.EntryType;
import com.oneiros.recalllog.RecallLog;
import com.oneiros.symbol.Symbol;
import com.oneiros.symbolcategory.SymbolCategory;
import com.oneiros.tag.Tag;
import com.oneiros.user.ThemePreference;
import com.oneiros.user.User;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record JsonBackupResponse(
        String schemaVersion,
        OffsetDateTime exportedAt,
        String source,
        BackupUser user,
        List<BackupSymbolCategory> symbolCategories,
        List<BackupSymbol> symbols,
        List<BackupEmotion> emotions,
        List<BackupTag> tags,
        List<BackupEntry> entries,
        List<BackupRecallLog> recallLogs
) {

    public record BackupUser(
            UUID id,
            String name,
            String email,
            String preferredLanguage,
            ThemePreference preferredTheme,
            OffsetDateTime createdAt,
            OffsetDateTime updatedAt
    ) {
        public static BackupUser from(User user) {
            return new BackupUser(
                    user.getId(),
                    user.getName(),
                    user.getEmail(),
                    user.getPreferredLanguage(),
                    user.getPreferredTheme(),
                    user.getCreatedAt(),
                    user.getUpdatedAt()
            );
        }
    }

    public record BackupSymbolCategory(
            UUID id,
            String name,
            String description,
            OffsetDateTime createdAt
    ) {
        public static BackupSymbolCategory from(SymbolCategory category) {
            return new BackupSymbolCategory(
                    category.getId(),
                    category.getName(),
                    category.getDescription(),
                    category.getCreatedAt()
            );
        }
    }

    public record BackupSymbol(
            UUID id,
            UUID categoryId,
            String name,
            String personalNotes,
            OffsetDateTime createdAt,
            OffsetDateTime updatedAt
    ) {
        public static BackupSymbol from(Symbol symbol) {
            return new BackupSymbol(
                    symbol.getId(),
                    symbol.getCategoryId(),
                    symbol.getName(),
                    symbol.getPersonalNotes(),
                    symbol.getCreatedAt(),
                    symbol.getUpdatedAt()
            );
        }
    }

    public record BackupEmotion(
            UUID id,
            String name,
            String colorHex,
            EmotionQuadrant quadrant,
            String glyph,
            OffsetDateTime createdAt
    ) {
        public static BackupEmotion from(Emotion emotion) {
            return new BackupEmotion(
                    emotion.getId(),
                    emotion.getName(),
                    emotion.getColorHex(),
                    emotion.getQuadrant(),
                    emotion.getGlyph(),
                    emotion.getCreatedAt()
            );
        }
    }

    public record BackupTag(
            UUID id,
            String name,
            OffsetDateTime createdAt
    ) {
        public static BackupTag from(Tag tag) {
            return new BackupTag(
                    tag.getId(),
                    tag.getName(),
                    tag.getCreatedAt()
            );
        }
    }

    public record BackupEntry(
            UUID id,
            String title,
            EntryType entryType,
            EntryStatus entryStatus,
            DreamSubtype dreamSubtype,
            Integer clarityLevel,
            LocalDate occurredAt,
            String rawNarrative,
            String freeAssociations,
            Long version,
            List<UUID> symbolIds,
            List<UUID> emotionIds,
            List<UUID> tagIds,
            OffsetDateTime createdAt,
            OffsetDateTime updatedAt
    ) {
        public static BackupEntry from(
                Entry entry,
                List<UUID> symbolIds,
                List<UUID> emotionIds,
                List<UUID> tagIds
        ) {
            return new BackupEntry(
                    entry.getId(),
                    entry.getTitle(),
                    entry.getEntryType(),
                    entry.getEntryStatus(),
                    entry.getDreamSubtype(),
                    entry.getClarityLevel(),
                    entry.getOccurredAt(),
                    entry.getRawNarrative(),
                    entry.getFreeAssociations(),
                    entry.getVersion(),
                    symbolIds,
                    emotionIds,
                    tagIds,
                    entry.getCreatedAt(),
                    entry.getUpdatedAt()
            );
        }
    }

    public record BackupRecallLog(
            UUID id,
            LocalDate loggedDate,
            OffsetDateTime createdAt
    ) {
        public static BackupRecallLog from(RecallLog recallLog) {
            return new BackupRecallLog(
                    recallLog.getId(),
                    recallLog.getLoggedDate(),
                    recallLog.getCreatedAt()
            );
        }
    }
}
