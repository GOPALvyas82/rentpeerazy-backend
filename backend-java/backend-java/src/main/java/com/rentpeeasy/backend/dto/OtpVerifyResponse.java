package com.rentpeeasy.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OtpVerifyResponse {
    private boolean verified;
    private String message;

    /**
     * Populated only when verifying PHONE_VERIFICATION completes registration
     * for a not-yet-logged-in user — lets the frontend auto-login right after
     * the code is accepted, instead of sending them back to a password form.
     */
    private AuthResponse auth;
}