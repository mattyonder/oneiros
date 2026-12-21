package com.oneiros.common.exception;

public class EntryVersionConflictException extends ResourceConflictException {

    public EntryVersionConflictException() {
        super("entry.error.versionConflict");
    }
}
