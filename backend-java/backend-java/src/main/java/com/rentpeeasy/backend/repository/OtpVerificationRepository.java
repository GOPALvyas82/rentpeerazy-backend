package com.rentpeeasy.backend.repository;

import com.rentpeeasy.backend.entity.OtpVerification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface OtpVerificationRepository extends JpaRepository<OtpVerification, UUID> {

    Optional<OtpVerification> findTopByIdentifierAndChannelAndPurposeAndConsumedFalseOrderByCreatedAtDesc(
            String identifier,
            OtpVerification.Channel channel,
            OtpVerification.Purpose purpose
    );
}