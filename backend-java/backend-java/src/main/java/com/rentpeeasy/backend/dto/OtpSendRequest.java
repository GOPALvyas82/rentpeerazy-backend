package com.rentpeeasy.backend.dto;

import com.rentpeeasy.backend.entity.OtpVerification;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OtpSendRequest {

    /** Phone number (for channel=PHONE) or email address (for channel=EMAIL). */
    @NotBlank(message = "Identifier is required")
    private String identifier;

    @NotNull(message = "Channel is required")
    private OtpVerification.Channel channel;

    @NotNull(message = "Purpose is required")
    private OtpVerification.Purpose purpose;
}