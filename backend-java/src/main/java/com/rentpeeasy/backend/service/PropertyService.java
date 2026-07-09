package com.rentpeeasy.backend.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rentpeeasy.backend.dto.OwnerStatsDto;
import com.rentpeeasy.backend.dto.PropertyDto;
import com.rentpeeasy.backend.dto.PropertyRequest;
import com.rentpeeasy.backend.entity.Property;
import com.rentpeeasy.backend.entity.User;
import com.rentpeeasy.backend.exception.ResourceNotFoundException;
import com.rentpeeasy.backend.repository.PropertyRepository;
import com.rentpeeasy.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PropertyService {

    private static final Set<String> SEARCHABLE_TYPES = Set.of(
            "PG",
            "FLAT",
            "VILLA",
            "ROOM"
    );

    private final PropertyRepository propertyRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    // ─────────────────────────────────────────────────────────────
    // Public APIs
    // ─────────────────────────────────────────────────────────────

    public List<PropertyDto> getAllProperties() {
        return propertyRepository.findAll()
                .stream()
                .map(this::mapToDto)
                .toList();
    }

    public PropertyDto getPropertyById(UUID id) {
        Property property = propertyRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Property not found: " + id
                        )
                );

        return mapToDto(property);
    }

    public List<PropertyDto> getFeaturedProperties() {
        return propertyRepository.findByIsFeaturedTrue()
                .stream()
                .map(this::mapToDto)
                .toList();
    }

    public List<PropertyDto> searchProperties(
            String city,
            String type,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            String q,
            String bhkType
    ) {

        if (type != null) {
            String normalizedType = type.trim().toUpperCase();

            if (SEARCHABLE_TYPES.contains(normalizedType)) {
                q = normalizedType;
                type = null;
            }
        }

        // Full-text keyword search
        if (q != null && !q.isBlank()) {
            return propertyRepository.fullTextSearch(q.trim())
                    .stream()
                    .map(this::mapToDto)
                    .toList();
        }

        Property.PropertyType propertyType = parsePropertyType(type);

        return propertyRepository.searchProperties(
                        city,
                        propertyType,
                        bhkType,
                        minPrice,
                        maxPrice
                )
                .stream()
                .map(this::mapToDto)
                .toList();
    }

    public List<PropertyDto> getOwnerProperties(String username) {
        return propertyRepository.findByOwnerUsername(username)
                .stream()
                .map(this::mapToDto)
                .toList();
    }

    public OwnerStatsDto getOwnerStats(String username) {

        long total =
                propertyRepository.countByOwnerUsername(username);

        long active =
                propertyRepository.countByOwnerUsernameAndStatus(
                        username,
                        "AVAILABLE"
                );

        long rented =
                propertyRepository.countByOwnerUsernameAndStatus(
                        username,
                        "RENTED"
                );

        BigDecimal revenue =
                propertyRepository.sumMonthlyRevenueByOwner(username);

        return OwnerStatsDto.builder()
                .totalListings(total)
                .activeListings(active)
                .rentedListings(rented)
                .monthlyRevenue(revenue)
                .revenueByMonth(buildRevenueByMonth(revenue))
                .build();
    }

    @Transactional
    public PropertyDto createProperty(
            PropertyRequest req,
            String username
    ) {

        User owner = userRepository.findByUsername(username)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found"
                        )
                );

        Property property = Property.builder()
                .owner(owner)
                .isVerified(false)
                .isFeatured(Boolean.TRUE.equals(req.getIsFeatured()))
                .status(
                        req.getStatus() != null
                                ? req.getStatus()
                                : "AVAILABLE"
                )
                .priceUnit(
                        req.getPriceUnit() != null
                                ? req.getPriceUnit()
                                : "month"
                )
                .build();

        applyRequest(property, req);

        return mapToDto(
                propertyRepository.save(property)
        );
    }

    @Transactional
    public PropertyDto updateProperty(
            UUID id,
            PropertyRequest req,
            String username
    ) {

        Property property = propertyRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Property not found: " + id
                        )
                );

        validateOwnership(property, username);

        applyRequest(property, req);

        return mapToDto(
                propertyRepository.save(property)
        );
    }

    @Transactional
    public PropertyDto verifyProperty(
            UUID id,
            boolean verified
    ) {

        Property property = propertyRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Property not found: " + id
                        )
                );

        property.setIsVerified(verified);

        return mapToDto(
                propertyRepository.save(property)
        );
    }

    @Transactional
    public void deleteProperty(
            UUID id,
            String username
    ) {

        Property property = propertyRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Property not found: " + id
                        )
                );

        validateOwnership(property, username);

        propertyRepository.delete(property);
    }

    // ─────────────────────────────────────────────────────────────
    // Private Helpers
    // ─────────────────────────────────────────────────────────────

    private void validateOwnership(
            Property property,
            String username
    ) {

        User caller = userRepository.findByUsername(username)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found"
                        )
                );

        boolean isAllowed =
                caller.getRole() == User.Role.ADMIN
                        || property.getOwner()
                        .getUsername()
                        .equals(username);

        if (!isAllowed) {
            throw new AccessDeniedException(
                    "You don't have permission to modify this property"
            );
        }
    }

    private Property.PropertyType parsePropertyType(
            String type
    ) {

        if (type == null || type.isBlank()) {
            return null;
        }

        try {
            return Property.PropertyType.valueOf(
                    type.toUpperCase()
            );
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private void applyRequest(
            Property property,
            PropertyRequest req
    ) {

        property.setTitle(req.getTitle());
        property.setDescription(req.getDescription());

        property.setType(req.getType());

        property.setCity(req.getCity());
        property.setLocality(req.getLocality());
        property.setLandmark(req.getLandmark());

        property.setPrice(req.getPrice());

        if (req.getPriceUnit() != null) {
            property.setPriceUnit(req.getPriceUnit());
        }

        property.setBeds(req.getBeds());
        property.setBaths(req.getBaths());
        property.setBhkType(req.getBhkType());

        property.setSquareFeet(req.getSquareFeet());

        property.setDeposit(req.getDeposit());

        property.setNegotiable(req.getNegotiable());

        property.setFurnishing(req.getFurnishing());

        property.setParking(req.getParking());

        property.setAvailableFrom(req.getAvailableFrom());

        property.setPreferredTenants(
                orEmpty(req.getPreferredTenants())
        );

        property.setFacing(req.getFacing());

        property.setFloor(req.getFloor());

        property.setTotalFloors(req.getTotalFloors());

        property.setPropertyAge(req.getPropertyAge());

        property.setBalcony(req.getBalcony());

        property.setImages(orEmpty(req.getImages()));

        property.setVideos(orEmpty(req.getVideos()));

        property.setAmenities(orEmpty(req.getAmenities()));

        property.setContactNumber(req.getContactNumber());

        if (req.getStatus() != null) {
            property.setStatus(req.getStatus());
        }

        property.setPgDetails(serialisePg(req));
    }

    private String serialisePg(PropertyRequest req) {

        if (req.getPgDetails() == null) {
            return null;
        }

        try {
            return objectMapper.writeValueAsString(
                    req.getPgDetails()
            );
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(
                    "Failed to serialize PG details",
                    e
            );
        }
    }

    private List<String> orEmpty(List<String> list) {
        return list != null ? list : List.of();
    }

    private List<OwnerStatsDto.MonthRevenue> buildRevenueByMonth(
            BigDecimal monthlyRevenue
    ) {

        DateTimeFormatter formatter =
                DateTimeFormatter.ofPattern("MMM yyyy");

        LocalDateTime now = LocalDateTime.now();

        return java.util.stream.IntStream.rangeClosed(0, 5)
                .mapToObj(i ->
                        new OwnerStatsDto.MonthRevenue(
                                now.minusMonths(5L - i)
                                        .format(formatter),
                                monthlyRevenue
                        )
                )
                .toList();
    }

    public PropertyDto mapToDto(Property property) {

        User owner = property.getOwner();

        String ownerName = Optional.ofNullable(
                        owner.getFullName()
                )
                .filter(name -> !name.isBlank())
                .orElse(owner.getUsername());

        return PropertyDto.builder()
                .id(property.getId())

                .title(property.getTitle())
                .description(property.getDescription())

                .type(property.getType())

                .city(property.getCity())
                .locality(property.getLocality())
                .landmark(property.getLandmark())

                .price(property.getPrice())
                .priceUnit(property.getPriceUnit())

                .beds(property.getBeds())
                .baths(property.getBaths())
                .bhkType(property.getBhkType())

                .squareFeet(property.getSquareFeet())

                .deposit(property.getDeposit())

                .negotiable(property.getNegotiable())

                .furnishing(property.getFurnishing())

                .parking(property.getParking())

                .availableFrom(property.getAvailableFrom())

                .preferredTenants(property.getPreferredTenants())

                .facing(property.getFacing())

                .floor(property.getFloor())

                .totalFloors(property.getTotalFloors())

                .propertyAge(property.getPropertyAge())

                .balcony(property.getBalcony())

                .isFeatured(property.getIsFeatured())

                .isVerified(property.getIsVerified())

                .images(property.getImages())

                .videos(property.getVideos())

                .amenities(property.getAmenities())

                .ownerId(owner.getId())

                .ownerName(ownerName)

                .contactNumber(property.getContactNumber())

                .status(property.getStatus())

                .pgDetails(property.getPgDetails())

                .createdAt(property.getCreatedAt())

                .updatedAt(property.getUpdatedAt())

                .build();
    }
}