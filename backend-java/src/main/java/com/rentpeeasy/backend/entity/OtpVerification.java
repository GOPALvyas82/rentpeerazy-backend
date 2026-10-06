package com.rentpeeasy.backend.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * A single OTP code issued for either phone or email verification. Each
 * send() creates a new row rather than reusing one, so history/rate-limiting
 * (based on createdAt of the latest row for the same identifier+purpose) is
 * simple and audit-friendly.
 */
@Entity
@Table(name = "otp_verifications")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class OtpVerification {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /** The phone number or email address the code was sent to. */
    @Column(nullable = false)
    private String identifier;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Channel channel;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Purpose purpose;

    @Column(name = "code_hash", nullable = false)
    private String codeHash;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    @Builder.Default
    @Column(nullable = false)
    private Integer attempts = 0;

    @Builder.Default
    @Column(nullable = false)
    private Boolean consumed = false;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public enum Channel {
        PHONE, EMAIL
    }

    public enum Purpose {
        PHONE_VERIFICATION, EMAIL_VERIFICATION,
        /** Sent on every login attempt (after password succeeds), including
         *  for already-verified/pre-existing accounts — this is the repeat
         *  per-login challenge, distinct from the one-time PHONE_VERIFICATION
         *  done at registration. */
        LOGIN
    }
}