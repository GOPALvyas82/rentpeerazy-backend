package com.rentpeeasy.backend.exception;

import lombok.Getter;

/**
 * Thrown by AuthService.login() when the account's phone number hasn't
 * completed OTP verification yet. Carries the phone number so the frontend
 * can jump straight to the OTP screen (and offer "resend code") without a
 * second round trip to look it up.
 */
@Getter
public class PhoneNotVerifiedException extends RuntimeException {
    private final String phoneNumber;

    public PhoneNotVerifiedException(String phoneNumber) {
        super("Please verify your phone number before logging in.");
        this.phoneNumber = phoneNumber;
    }
}