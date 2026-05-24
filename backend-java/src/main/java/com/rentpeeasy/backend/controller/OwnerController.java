package com.rentpeeasy.backend.controller;

import com.rentpeeasy.backend.dto.OwnerStatsDto;
import com.rentpeeasy.backend.dto.PropertyDto;
import com.rentpeeasy.backend.service.PropertyService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/owner")
@RequiredArgsConstructor
public class OwnerController {

    private final PropertyService propertyService;

    /** GET /api/owner/properties — logged-in owner's listings only. */
    @GetMapping("/properties")
    public ResponseEntity<List<PropertyDto>> getMyProperties(Authentication authentication) {
        return ResponseEntity.ok(propertyService.getOwnerProperties(authentication.getName()));
    }

    /** GET /api/owner/stats — dashboard aggregate numbers. */
    @GetMapping("/stats")
    public ResponseEntity<OwnerStatsDto> getMyStats(Authentication authentication) {
        return ResponseEntity.ok(propertyService.getOwnerStats(authentication.getName()));
    }
}