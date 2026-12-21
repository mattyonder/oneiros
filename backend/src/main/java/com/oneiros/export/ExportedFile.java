package com.oneiros.export;

import org.springframework.http.MediaType;

public record ExportedFile(
        String filename,
        MediaType mediaType,
        byte[] content
) {
}
