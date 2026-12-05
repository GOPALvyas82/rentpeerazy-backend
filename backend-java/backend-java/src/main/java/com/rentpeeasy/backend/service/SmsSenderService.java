package com.rentpeeasy.backend.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

/**
 * Sends OTP SMS via Twilio's REST API (plain HTTP + Basic Auth — no SDK
 * dependency needed). Twilio's free trial is the standard "temp/dev" SMS
 * gateway: it gives real credit to send real texts, the same code path you'll
 * use in production, but a TRIAL account can only text phone numbers you've
 * first verified in the Twilio console (Console -> Phone Numbers -> Verified
 * Caller IDs) — that's a Twilio account limitation, not something this code
 * can route around. Upgrading the same Twilio account later removes that
 * restriction with zero code changes (just billing).
 *
 * If twilio.account-sid is left as the placeholder (no Twilio account wired
 * up yet), we log the OTP instead of calling the API, so the rest of the
 * flow still works while you're setting the gateway up.
 */
@Service
@Slf4j
public class SmsSenderService {

    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${twilio.account-sid:}")
    private String accountSid;

    @Value("${twilio.auth-token:}")
    private String authToken;

    @Value("${twilio.from-number:}")
    private String fromNumber;

    private boolean isConfigured() {
        return accountSid != null && !accountSid.isBlank()
                && !accountSid.startsWith("your-twilio");
    }

    public void sendOtpSms(String toPhoneNumber, String code, int expiryMinutes) {
        String body = "Your RentPEasy verification code is " + code
                + ". It expires in " + expiryMinutes + " minutes.";

        if (!isConfigured()) {
            log.warn("[DEV OTP] SMS gateway not configured yet — printing instead of sending. "
                    + "To -> {} | Code -> {}", toPhoneNumber, code);
            return;
        }

        try {
            String url = "https://api.twilio.com/2010-04-01/Accounts/" + accountSid + "/Messages.json";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
            headers.setBasicAuth(accountSid, authToken);

            MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
            form.add("To", toPhoneNumber);
            form.add("From", fromNumber);
            form.add("Body", body);

            HttpEntity<MultiValueMap<String, String>> request = new HttpEntity<>(form, headers);
            HttpStatusCode status = restTemplate.postForEntity(url, request, String.class).getStatusCode();
            log.info("OTP SMS dispatched to {} (Twilio status {})", toPhoneNumber, status);
        } catch (Exception ex) {
            // A trial-account "unverified number" rejection is the most likely
            // failure here — don't 500 the request, the code is already saved.
            log.error("Failed to send OTP SMS to {}: {}", toPhoneNumber, ex.getMessage());
            log.warn("[DEV OTP FALLBACK] To -> {} | Code -> {}", toPhoneNumber, code);
        }
    }
}