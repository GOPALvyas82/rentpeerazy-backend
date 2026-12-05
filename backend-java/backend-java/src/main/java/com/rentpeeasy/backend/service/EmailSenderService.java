package com.rentpeeasy.backend.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/**
 * Sends OTP emails via Spring's JavaMailSender. In dev, point spring.mail.*
 * (application-dev.properties) at a Mailtrap "sandbox" inbox — a free
 * fake-SMTP testing service: every email actually leaves the app over real
 * SMTP, but lands in your private Mailtrap inbox instead of a real
 * mailbox, so you can see exactly what a user would receive without
 * spamming real addresses. Swapping to production later is just swapping
 * spring.mail.* to a real SMTP provider (SES, SendGrid, Gmail, etc.) —
 * no code change.
 *
 * If spring.mail.username is left as the placeholder (no Mailtrap account
 * wired up yet), we don't fail the request — we log the OTP instead, so
 * registration/verification still works end-to-end while you're setting
 * the gateway up.
 */
@Service
@Slf4j
public class EmailSenderService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${app.mail.from:no-reply@rentpeeasy.local}")
    private String fromAddress;

    public EmailSenderService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    private boolean isConfigured() {
        return mailUsername != null && !mailUsername.isBlank()
                && !mailUsername.contains("your-mailtrap");
    }

    public void sendOtpEmail(String toEmail, String code, int expiryMinutes) {
        String subject = "Your RentPEasy verification code";
        String body = "Your verification code is " + code + ". It expires in "
                + expiryMinutes + " minutes. Do not share this code with anyone.";

        if (!isConfigured()) {
            log.warn("[DEV OTP] Email gateway not configured yet — printing instead of sending. "
                    + "To -> {} | Code -> {}", toEmail, code);
            return;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(toEmail);
            message.setFrom(fromAddress);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
            log.info("OTP email dispatched to {}", toEmail);
        } catch (Exception ex) {
            // Never let a flaky dev SMTP sandbox 500 the whole request — the code
            // is already persisted, so log loudly and let the user retry/resend.
            log.error("Failed to send OTP email to {}: {}", toEmail, ex.getMessage());
            log.warn("[DEV OTP FALLBACK] To -> {} | Code -> {}", toEmail, code);
        }
    }
}