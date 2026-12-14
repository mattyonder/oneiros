package com.oneiros.common.exception;

public class TagAlreadyExistsException extends ResourceConflictException {

    public TagAlreadyExistsException() {
        super("tag.error.alreadyExists");
    }
}
