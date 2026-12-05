package com.rentpeeasy.backend.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Kicks off the passwordless login OTP by username — the owner never types
 * their phone number for this, the account's own phone (resolved server
 * side) is where the code actually goes.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginOtpSendRequest {

    @NotBlank(message = "Username is required")
    private String username;
}