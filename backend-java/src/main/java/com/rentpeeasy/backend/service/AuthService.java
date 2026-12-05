package com.rentpeeasy.backend.service;

import com.rentpeeasy.backend.dto.*;
import com.rentpeeasy.backend.entity.OtpVerification;
import com.rentpeeasy.backend.entity.RefreshToken;
import com.rentpeeasy.backend.entity.User;
import com.rentpeeasy.backend.exception.PhoneNotVerifiedException;
import com.rentpeeasy.backend.exception.ResourceNotFoundException;
import com.rentpeeasy.backend.repository.RefreshTokenRepository;
import com.rentpeeasy.backend.repository.UserRepository;
import com.rentpeeasy.backend.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authenticationManager;
    private final UserDetailsService userDetailsService;
    private final OtpService otpService;

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        // An account that never completed phone verification doesn't count
        // as a real registered user — free up its username/email instead of
        // letting an abandoned signup permanently squat them.
        userRepository.findByUsername(request.getUsername()).ifPresent(existing -> {
            if (Boolean.TRUE.equals(existing.getPhoneVerified())) {
                throw new IllegalArgumentException("Username already exists");
            }
            userRepository.delete(existing);
        });
        userRepository.findByEmail(request.getEmail()).ifPresent(existing -> {
            if (Boolean.TRUE.equals(existing.getPhoneVerified())) {
                throw new IllegalArgumentException("Email already exists");
            }
            userRepository.delete(existing);
        });

        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName())
                .phoneNumber(request.getPhoneNumber())
                .role(User.Role.valueOf(request.getRole().name()))
                .enabled(true)
                .phoneVerified(false)
                .emailVerified(false)
                .build();

        user = userRepository.save(user);

        // Registration is not a session yet — phone verification is
        // mandatory before login works, so kick off the OTP right away
        // instead of waiting for a separate "send code" call.
        otpService.sendOtp(user.getPhoneNumber(), OtpVerification.Channel.PHONE,
                OtpVerification.Purpose.PHONE_VERIFICATION);

        return RegisterResponse.builder()
                .userId(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .phoneNumber(user.getPhoneNumber())
                .requiresPhoneVerification(true)
                .message("Account created. Enter the code sent to your phone to finish signing in.")
                .build();
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword()));

        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!Boolean.TRUE.equals(user.getPhoneVerified())) {
            // Never completed the one-time phone verification from
            // registration (e.g. signup was interrupted) — finish that first.
            throw new PhoneNotVerifiedException(user.getPhoneNumber());
        }

        // Password login is its own standalone method now — no follow-up OTP
        // tacked on. OTP sign-in (Login.tsx's "OTP" tab / purpose=LOGIN) is
        // the separate, genuinely passwordless alternative; it doesn't touch
        // this path at all.
        return issueTokensAfterVerification(user);
    }

    /**
     * Username-based entry point for the passwordless OTP login method —
     * the person only ever types their username; this resolves it to the
     * account's phone number and sends the LOGIN-purpose OTP there, same as
     * if they'd typed the phone number directly. Mirrors login()'s own
     * not-verified check so an unfinished signup gets routed the same way
     * either method is used.
     */
    @Transactional
    public LoginOtpSendResponse sendLoginOtp(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("No account found for username " + username));

        if (!Boolean.TRUE.equals(user.getPhoneVerified())) {
            throw new PhoneNotVerifiedException(user.getPhoneNumber());
        }

        otpService.sendOtp(user.getPhoneNumber(), OtpVerification.Channel.PHONE, OtpVerification.Purpose.LOGIN);

        return LoginOtpSendResponse.builder()
                .identifier(user.getPhoneNumber())
                .maskedIdentifier(maskPhone(user.getPhoneNumber()))
                .message("Code sent.")
                .build();
    }

    @Transactional
    public AuthResponse refreshToken(RefreshTokenRequest request) {
        RefreshToken rt = refreshTokenRepository.findByToken(request.getRefreshToken())
                .orElseThrow(() -> new IllegalArgumentException("Invalid refresh token"));

        if (rt.isExpired()) {
            refreshTokenRepository.delete(rt);
            throw new IllegalArgumentException("Refresh token expired");
        }

        return AuthResponse.builder()
                .accessToken(jwtUtil.generateAccessToken(rt.getUser()))
                .refreshToken(rt.getToken())
                .tokenType("Bearer")
                .user(mapToUserDto(rt.getUser()))
                .build();
    }

    @Transactional
    public void logout(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        refreshTokenRepository.findByUser(user).ifPresent(refreshTokenRepository::delete);
    }

    @Transactional
    public UserDto updateProfile(String username, UpdateProfileRequest req) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (req.getFullName()    != null) user.setFullName(req.getFullName());
        if (req.getPhoneNumber() != null) user.setPhoneNumber(req.getPhoneNumber());
        if (req.getAvatarUrl()   != null) user.setAvatarUrl(req.getAvatarUrl());
        return mapToUserDto(userRepository.save(user));
    }

    /**
     * Issues a fresh access + refresh token pair for a user who just proved
     * ownership of their phone via OTP (called from OtpController right after
     * PHONE_VERIFICATION or LOGIN succeeds) — same token-issuing path either
     * way, so the account behaves identically afterward. Drops any existing
     * refresh token first so repeated logins don't pile up stale ones.
     */
    @Transactional
    public AuthResponse issueTokensAfterVerification(User user) {
        refreshTokenRepository.findByUser(user).ifPresent(refreshTokenRepository::delete);
        return buildAuthResponse(user, createRefreshToken(user));
    }

    // ── helpers ───────────────────────────────────────────────────────────

    private AuthResponse buildAuthResponse(User user, String refreshToken) {
        return AuthResponse.builder()
                .accessToken(jwtUtil.generateAccessToken(user))
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .user(mapToUserDto(user))
                .build();
    }

    private String createRefreshToken(User user) {
        RefreshToken rt = RefreshToken.builder()
                .token(UUID.randomUUID().toString())
                .user(user)
                .expiryDate(Instant.now().plusMillis(86_400_000))
                .build();
        return refreshTokenRepository.save(rt).getToken();
    }

    /** "8899889988" → "••••••9988" — keeps the last 4 digits visible so the
     *  person can recognize their own number without it being fully shown. */
    private String maskPhone(String phone) {
        if (phone == null || phone.length() <= 4) return phone;
        String lastFour = phone.substring(phone.length() - 4);
        return "•".repeat(phone.length() - 4) + lastFour;
    }

    public UserDto mapToUserDto(User user) {
        return UserDto.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .phoneNumber(user.getPhoneNumber())
                .avatarUrl(user.getAvatarUrl())
                .role(user.getRole().name())
                .phoneVerified(user.getPhoneVerified())
                .emailVerified(user.getEmailVerified())
                .createdAt(user.getCreatedAt())
                .build();
    }
}