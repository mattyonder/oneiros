package com.oneiros.common.exception;

public class EntryNotFoundException extends ResourceNotFoundException {

    public EntryNotFoundException() {
        super("entry.error.notFound");
    }
}
