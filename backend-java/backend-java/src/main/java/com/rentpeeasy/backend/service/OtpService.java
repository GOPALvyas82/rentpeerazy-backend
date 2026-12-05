package com.rentpeeasy.backend.service;

import com.rentpeeasy.backend.entity.OtpVerification;
import com.rentpeeasy.backend.entity.User;
import com.rentpeeasy.backend.exception.ResourceNotFoundException;
import com.rentpeeasy.backend.repository.OtpVerificationRepository;
import com.rentpeeasy.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

@Service
@RequiredArgsConstructor
public class OtpService {

    private final OtpVerificationRepository otpRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailSenderService emailSenderService;
    private final SmsSenderService smsSenderService;

    @Value("${app.otp.expiry-minutes:10}")
    private int expiryMinutes;

    @Value("${app.otp.resend-cooldown-seconds:30}")
    private int resendCooldownSeconds;

    @Value("${app.otp.max-attempts:5}")
    private int maxAttempts;

    /**
     * Dev/QA-only bypass code that verifies ANY identifier without needing a
     * real OTP to have been sent. Blank by default (disabled) — only set
     * via the OTP_MASTER_CODE env var on a local/dev/staging box, never in
     * a real deployment. Every use is logged loudly so it can't go unnoticed
     * if it's ever left on somewhere it shouldn't be.
     */
    @Value("${app.otp.master-code:}")
    private String masterCode;

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(OtpService.class);

    /** Generates, persists and dispatches a new 6-digit OTP. */
    @Transactional
    public void sendOtp(String identifier, OtpVerification.Channel channel, OtpVerification.Purpose purpose) {
        otpRepository
                .findTopByIdentifierAndChannelAndPurposeAndConsumedFalseOrderByCreatedAtDesc(identifier, channel, purpose)
                .ifPresent(previous -> {
                    long secondsSinceLastSend = ChronoUnit.SECONDS.between(previous.getCreatedAt(), LocalDateTime.now());
                    if (secondsSinceLastSend < resendCooldownSeconds) {
                        throw new IllegalArgumentException(
                                "Please wait " + (resendCooldownSeconds - secondsSinceLastSend)
                                        + " seconds before requesting another code.");
                    }
                    // Superseded by the new code below — stop it from being usable.
                    previous.setConsumed(true);
                    otpRepository.save(previous);
                });

        String code = String.format("%06d", RANDOM.nextInt(1_000_000));

        OtpVerification otp = OtpVerification.builder()
                .identifier(identifier)
                .channel(channel)
                .purpose(purpose)
                .codeHash(passwordEncoder.encode(code))
                .expiresAt(LocalDateTime.now().plusMinutes(expiryMinutes))
                .attempts(0)
                .consumed(false)
                .build();
        otpRepository.save(otp);

        if (channel == OtpVerification.Channel.EMAIL) {
            emailSenderService.sendOtpEmail(identifier, code, expiryMinutes);
        } else {
            smsSenderService.sendOtpSms(identifier, code, expiryMinutes);
        }
    }

    /**
     * Validates the code and, on success, flips the matching verified flag on
     * the User whose phone/email is {@code identifier}. Returns that User so
     * the caller (AuthService) can decide whether to also issue login tokens.
     */
    @Transactional
    public User verifyOtp(String identifier, OtpVerification.Channel channel, OtpVerification.Purpose purpose, String code) {
        if (masterCode != null && !masterCode.isBlank() && masterCode.equals(code)) {
            log.warn("OTP master-code bypass used for identifier={} channel={} purpose={} — " +
                    "this should only ever happen on a dev/test environment", identifier, channel, purpose);
            return applyVerification(identifier, channel, purpose);
        }

        OtpVerification otp = otpRepository
                .findTopByIdentifierAndChannelAndPurposeAndConsumedFalseOrderByCreatedAtDesc(identifier, channel, purpose)
                .orElseThrow(() -> new IllegalArgumentException(
                        "No pending verification code found. Please request a new one."));

        if (otp.getExpiresAt().isBefore(LocalDateTime.now())) {
            otp.setConsumed(true);
            otpRepository.save(otp);
            throw new IllegalArgumentException("This code has expired. Please request a new one.");
        }

        if (otp.getAttempts() >= maxAttempts) {
            otp.setConsumed(true);
            otpRepository.save(otp);
            throw new IllegalArgumentException("Too many incorrect attempts. Please request a new code.");
        }

        if (!passwordEncoder.matches(code, otp.getCodeHash())) {
            otp.setAttempts(otp.getAttempts() + 1);
            otpRepository.save(otp);
            throw new IllegalArgumentException("Incorrect code. Please try again.");
        }

        otp.setConsumed(true);
        otpRepository.save(otp);

        return applyVerification(identifier, channel, purpose);
    }

    /**
     * Looks up the user by phone/email and, for the two one-time verification
     * purposes, flips the matching verified flag. LOGIN deliberately touches
     * neither flag — the account was already fully verified before a login
     * OTP could even be sent, this just confirms the code and returns the
     * user so the caller can issue tokens.
     */
    private User applyVerification(String identifier, OtpVerification.Channel channel, OtpVerification.Purpose purpose) {
        User user = (channel == OtpVerification.Channel.PHONE
                ? userRepository.findByPhoneNumber(identifier)
                : userRepository.findByEmail(identifier))
                .orElseThrow(() -> new ResourceNotFoundException("No account found for " + identifier));

        if (purpose == OtpVerification.Purpose.PHONE_VERIFICATION) {
            user.setPhoneVerified(true);
        } else if (purpose == OtpVerification.Purpose.EMAIL_VERIFICATION) {
            user.setEmailVerified(true);
        }
        return userRepository.save(user);
    }
}