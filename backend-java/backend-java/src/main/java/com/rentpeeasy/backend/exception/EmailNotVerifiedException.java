package com.rentpeeasy.backend.exception;

import lombok.Getter;

/**
 * Thrown when a not-yet-email-verified OWNER tries to create a property
 * listing. Carries the email so the frontend can jump straight to the OTP
 * screen pre-filled with the right identifier.
 */
@Getter
public class EmailNotVerifiedException extends RuntimeException {
    private final String email;

    public EmailNotVerifiedException(String email) {
        super("Please verify your email address before posting a property.");
        this.email = email;
    }
}