package com.rentpeeasy.backend.exception;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ErrorResponse {
    private int status;
    private String message;
    private LocalDateTime timestamp;
    private String path;

    /** Machine-readable code for cases the frontend needs to branch on,
     *  e.g. "PHONE_NOT_VERIFIED" / "EMAIL_NOT_VERIFIED". Null for ordinary errors. */
    private String errorCode;

    /** The phone number or email tied to errorCode, when relevant (null otherwise). */
    private String identifier;

    public ErrorResponse(int status, String message, LocalDateTime timestamp, String path) {
        this.status = status;
        this.message = message;
        this.timestamp = timestamp;
        this.path = path;
    }
}