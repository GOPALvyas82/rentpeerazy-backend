package com.rentpeeasy.backend.controller;

import com.rentpeeasy.backend.dto.PropertyDto;
import com.rentpeeasy.backend.dto.PropertyRequest;
import com.rentpeeasy.backend.service.PropertyService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/properties")
@RequiredArgsConstructor
public class PropertyController {

    private final PropertyService propertyService;

    /**
     * GET /api/properties
     *   ?city=      — matches city column OR locality column
     *   ?type=      — PropertyType enum value
     *   ?minPrice=  — minimum monthly rent (INR)
     *   ?maxPrice=  — maximum monthly rent (INR)
     *   ?q=         — full-text keyword across title + locality
     */
    @GetMapping
    public ResponseEntity<List<PropertyDto>> getAllProperties(
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) List<String> types,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String bhkType,
            @RequestParam(required = false) List<String> bhkTypes,
            @RequestParam(required = false) List<String> furnishing,
            @RequestParam(required = false) List<String> parking,
            @RequestParam(required = false) List<String> tenants,
            @RequestParam(required = false) List<String> pets,
            @RequestParam(required = false) List<String> food,
            @RequestParam(required = false) List<String> drinking,
            @RequestParam(required = false) List<String> priceUnits,
            @RequestParam(required = false) List<String> security,
            @RequestParam(required = false) List<String> pgFor,
            @RequestParam(required = false) List<String> sharing,
            @RequestParam(required = false) Boolean verifiedOnly,
            @RequestParam(required = false) Boolean premiumOnly,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Long stateId,
            @RequestParam(required = false) Long cityId,
            @RequestParam(required = false) Long areaId,
            @RequestParam(required = false) Long subAreaId
    ) {
        boolean hasFilter =
                stateId != null
                        || cityId != null
                        || areaId != null
                        || subAreaId != null
                        || city != null
                        || type != null
                        || hasValues(types)
                        || minPrice != null
                        || maxPrice != null
                        || q != null
                        || bhkType != null
                        || hasValues(bhkTypes)
                        || hasValues(furnishing)
                        || hasValues(parking)
                        || hasValues(tenants)
                        || hasValues(pets)
                        || hasValues(food)
                        || hasValues(drinking)
                        || hasValues(priceUnits)
                        || hasValues(security)
                        || hasValues(pgFor)
                        || hasValues(sharing)
                        || Boolean.TRUE.equals(verifiedOnly)
                        || Boolean.TRUE.equals(premiumOnly)
                        || (sort != null && !sort.isBlank());

        if (hasFilter) {
            return ResponseEntity.ok(
                    propertyService.searchProperties(
                            stateId,
                            cityId,
                            areaId,
                            subAreaId,
                            city,
                            type,
                            types,
                            minPrice,
                            maxPrice,
                            q,
                            bhkType,
                            bhkTypes,
                            furnishing,
                            parking,
                            tenants,
                            pets,
                            food,
                            drinking,
                            priceUnits,
                            security,
                            pgFor,
                            sharing,
                            verifiedOnly,
                            premiumOnly,
                            sort
                    )
            );
        }

        return ResponseEntity.ok(propertyService.getAllProperties());
    }
    private boolean hasValues(List<String> values) {
        return values != null && !values.isEmpty();
    }

    // /featured MUST be declared before /{id} so Spring doesn't
    // try to parse "featured" as a UUID path variable.
    @GetMapping("/featured")
    public ResponseEntity<List<PropertyDto>> getFeaturedProperties() {
        return ResponseEntity.ok(propertyService.getFeaturedProperties());
    }

    @GetMapping("/{id}")
    public ResponseEntity<PropertyDto> getPropertyById(@PathVariable UUID id) {
        return ResponseEntity.ok(propertyService.getPropertyById(id));
    }

    @PostMapping
    public ResponseEntity<PropertyDto> createProperty(
            @Valid @RequestBody PropertyRequest request,
            Authentication authentication
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(propertyService.createProperty(request, authentication.getName()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PropertyDto> updateProperty(
            @PathVariable UUID id,
            @Valid @RequestBody PropertyRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                propertyService.updateProperty(id, request, authentication.getName()));
    }

    /** Standard 204 No Content on successful delete. */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProperty(
            @PathVariable UUID id,
            Authentication authentication
    ) {
        propertyService.deleteProperty(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }

    /**
     * PATCH /api/properties/:id/verify
     * Admin-only. Body: { "verified": true }
     */
    @PatchMapping("/{id}/verify")
    public ResponseEntity<PropertyDto> verifyProperty(
            @PathVariable UUID id,
            @RequestBody Map<String, Boolean> body
    ) {
        return ResponseEntity.ok(
                propertyService.verifyProperty(id, Boolean.TRUE.equals(body.get("verified"))));
    }
}