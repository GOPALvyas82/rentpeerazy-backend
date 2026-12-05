package com.rentpeeasy.backend.exception;

import lombok.Getter;

/**
 * Thrown by AuthService.login() after the username/password check succeeds,
 * to require a fresh OTP on every login — including for already-verified,
 * pre-existing accounts. AuthService has already sent the code by the time
 * this is thrown, so the frontend just needs to jump to the OTP screen.
 */
@Getter
public class LoginOtpRequiredException extends RuntimeException {
    private final String phoneNumber;

    public LoginOtpRequiredException(String phoneNumber) {
        super("Enter the verification code sent to your phone to finish signing in.");
        this.phoneNumber = phoneNumber;
    }
}