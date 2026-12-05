package com.rentpeeasy.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Response for the username-based login-OTP send. {@code identifier} is the
 * real phone number the code was sent to — the frontend carries it forward
 * to the existing /verify-otp screen (resend + verify both already work on
 * a phone identifier, unchanged). {@code maskedIdentifier} is what's safe
 * to show the person in a toast/UI without printing their full number.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginOtpSendResponse {
    private String identifier;
    private String maskedIdentifier;
    private String message;
}