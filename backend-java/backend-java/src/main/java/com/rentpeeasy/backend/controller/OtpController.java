package com.rentpeeasy.backend.controller;

import com.rentpeeasy.backend.dto.AuthResponse;
import com.rentpeeasy.backend.dto.LoginOtpSendRequest;
import com.rentpeeasy.backend.dto.LoginOtpSendResponse;
import com.rentpeeasy.backend.dto.OtpSendRequest;
import com.rentpeeasy.backend.dto.OtpVerifyRequest;
import com.rentpeeasy.backend.dto.OtpVerifyResponse;
import com.rentpeeasy.backend.entity.OtpVerification;
import com.rentpeeasy.backend.entity.User;
import com.rentpeeasy.backend.service.AuthService;
import com.rentpeeasy.backend.service.OtpService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;

/**
 * Public (unauthenticated) endpoints — phone verification happens before a
 * user has a session at all, so these can't require a Bearer token. Email
 * verification (used later, to unlock posting a property) reuses the same
 * two endpoints for simplicity; the OTP itself is still what proves
 * ownership of the address either way.
 */
@RestController
@RequestMapping("/api/auth/otp")
@RequiredArgsConstructor
public class OtpController {

    private final OtpService otpService;
    private final AuthService authService;

    @PostMapping("/send")
    public ResponseEntity<OtpVerifyResponse> send(@Valid @RequestBody OtpSendRequest request) {
        otpService.sendOtp(request.getIdentifier(), request.getChannel(), request.getPurpose());
        return ResponseEntity.ok(
                OtpVerifyResponse.builder()
                        .verified(false)
                        .message("Verification code sent.")
                        .build()
        );
    }

    /**
     * Passwordless login, by username — no phone number typed here. Looks up
     * the account's own phone number and sends the LOGIN-purpose OTP there;
     * the frontend carries the returned `identifier` forward to /verify.
     */
    @PostMapping("/login/send")
    public ResponseEntity<LoginOtpSendResponse> sendForLogin(@Valid @RequestBody LoginOtpSendRequest request) {
        return ResponseEntity.ok(authService.sendLoginOtp(request.getUsername()));
    }

    @PostMapping("/verify")
    public ResponseEntity<OtpVerifyResponse> verify(@Valid @RequestBody OtpVerifyRequest request) {
        User user = otpService.verifyOtp(
                request.getIdentifier(), request.getChannel(), request.getPurpose(), request.getCode());

        AuthResponse auth = null;
        // Issue tokens right after: PHONE_VERIFICATION completes registration
        // (the user just proved phone ownership, no reason to make them
        // re-enter their password), and LOGIN completes the per-login OTP
        // challenge (password already checked out in AuthService.login()
        // before this code was even sent).
        if (request.getPurpose() == OtpVerification.Purpose.PHONE_VERIFICATION
                || request.getPurpose() == OtpVerification.Purpose.LOGIN) {
            auth = authService.issueTokensAfterVerification(user);
        }

        return ResponseEntity.ok(
                OtpVerifyResponse.builder()
                        .verified(true)
                        .message("Verified successfully.")
                        .auth(auth)
                        .build()
        );
    }
}