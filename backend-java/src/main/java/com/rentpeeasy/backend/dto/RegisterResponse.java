package com.rentpeeasy.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

/**
 * Returned by POST /api/auth/register. Deliberately carries no tokens —
 * phone verification is mandatory before a session is issued, so the
 * frontend routes straight to the OTP screen instead of being logged in.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RegisterResponse {
    private UUID userId;
    private String username;
    private String email;
    private String phoneNumber;
    private boolean requiresPhoneVerification;
    private String message;
}