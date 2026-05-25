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
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PropertyService {

    private final PropertyRepository propertyRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    public List<PropertyDto> getAllProperties() {
        return propertyRepository.findAll().stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    public PropertyDto getPropertyById(UUID id) {
        return mapToDto(propertyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Property not found: " + id)));
    }

    public List<PropertyDto> getFeaturedProperties() {
        return propertyRepository.findByIsFeaturedTrue().stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    public List<PropertyDto> searchProperties(
            String cityOrLocality,
            String type,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            String q
    ) {

        // support frontend sending type=PG
        if (type != null && type.equalsIgnoreCase("PG")) {
            q = "PG";
            type = null;
        }
        if (type != null && type.equalsIgnoreCase("FLAT")) {
            q = "FLAT";
            type = null;
        }

        if (type != null && type.equalsIgnoreCase("APARTMENT")) {
            q = "APARTMENT";
            type = null;
        }

        if (type != null && type.equalsIgnoreCase("VILLA")) {
            q = "VILLA";
            type = null;
        }

        if (type != null && type.equalsIgnoreCase("COMMERCIAL")) {
            q = "COMMERCIAL";
            type = null;
        }

        if (type != null && type.equalsIgnoreCase("ROOM")) {
            q = "ROOM";
            type = null;
        }

        // existing keyword search
        if (q != null && !q.isBlank()) {
            return propertyRepository.fullTextSearch(q.trim())
                    .stream()
                    .map(this::mapToDto)
                    .collect(Collectors.toList());
        }

        Property.PropertyType propertyType = null;

        if (type != null && !type.isBlank()) {
            try {
                propertyType = Property.PropertyType.valueOf(type.toUpperCase());
            } catch (IllegalArgumentException ignored) {
            }
        }

        return propertyRepository.searchProperties(
                        cityOrLocality,
                        propertyType,
                        minPrice,
                        maxPrice
                )
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    public List<PropertyDto> getOwnerProperties(String username) {
        return propertyRepository.findByOwnerUsername(username).stream()
                .map(this::mapToDto).collect(Collectors.toList());
    }

    public OwnerStatsDto getOwnerStats(String username) {
        long total  = propertyRepository.countByOwnerUsername(username);
        long active = propertyRepository.countByOwnerUsernameAndStatus(username, "AVAILABLE");
        long rented = propertyRepository.countByOwnerUsernameAndStatus(username, "RENTED");
        BigDecimal revenue = propertyRepository.sumMonthlyRevenueByOwner(username);

        return OwnerStatsDto.builder()
                .totalListings(total)
                .activeListings(active)
                .rentedListings(rented)
                .monthlyRevenue(revenue)
                .revenueByMonth(buildRevenueByMonth(revenue))
                .build();
    }

    @Transactional
    public PropertyDto createProperty(PropertyRequest req, String username) {
        User owner = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Property p = Property.builder()
                .title(req.getTitle())
                .description(req.getDescription())
                .type(req.getType())
                .city(req.getCity())
                .locality(req.getLocality())
                .landmark(req.getLandmark())
                .price(req.getPrice())
                .priceUnit(req.getPriceUnit() != null ? req.getPriceUnit() : "month")
                .beds(req.getBeds())
                .baths(req.getBaths())
                .squareFeet(req.getSquareFeet())
                .deposit(req.getDeposit())
                .negotiable(req.getNegotiable())
                .furnishing(req.getFurnishing())
                .parking(req.getParking())
                .availableFrom(req.getAvailableFrom())
                .preferredTenants(orEmpty(req.getPreferredTenants()))
                .facing(req.getFacing())
                .floor(req.getFloor())
                .totalFloors(req.getTotalFloors())
                .propertyAge(req.getPropertyAge())
                .balcony(req.getBalcony())
                .isFeatured(Boolean.TRUE.equals(req.getIsFeatured()))
                .isVerified(false)   // only admin can verify
                .images(orEmpty(req.getImages()))
                .videos(orEmpty(req.getVideos()))
                .amenities(orEmpty(req.getAmenities()))
                .owner(owner)
                .contactNumber(req.getContactNumber())
                .status(req.getStatus() != null ? req.getStatus() : "AVAILABLE")
                .pgDetails(serialisePg(req))
                .build();

        return mapToDto(propertyRepository.save(p));
    }

    @Transactional
    public PropertyDto updateProperty(UUID id, PropertyRequest req, String username) {
        Property p = propertyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Property not found: " + id));

        User caller = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (caller.getRole() != User.Role.ADMIN &&
                !p.getOwner().getUsername().equals(username)) {
            throw new AccessDeniedException("You don't have permission to update this property");
        }

        p.setTitle(req.getTitle());
        p.setDescription(req.getDescription());
        p.setType(req.getType());
        p.setCity(req.getCity());
        p.setLocality(req.getLocality());
        p.setLandmark(req.getLandmark());
        p.setPrice(req.getPrice());
        p.setPriceUnit(req.getPriceUnit());
        p.setBeds(req.getBeds());
        p.setBaths(req.getBaths());
        p.setSquareFeet(req.getSquareFeet());
        p.setDeposit(req.getDeposit());
        p.setNegotiable(req.getNegotiable());
        p.setFurnishing(req.getFurnishing());
        p.setParking(req.getParking());
        p.setAvailableFrom(req.getAvailableFrom());
        p.setFacing(req.getFacing());
        p.setFloor(req.getFloor());
        p.setTotalFloors(req.getTotalFloors());
        p.setPropertyAge(req.getPropertyAge());
        p.setBalcony(req.getBalcony());
        if (req.getPreferredTenants() != null) p.setPreferredTenants(req.getPreferredTenants());
        p.setImages(orEmpty(req.getImages()));
        p.setVideos(orEmpty(req.getVideos()));
        p.setAmenities(orEmpty(req.getAmenities()));
        p.setContactNumber(req.getContactNumber());
        p.setStatus(req.getStatus());
        p.setPgDetails(serialisePg(req));

        return mapToDto(propertyRepository.save(p));
    }

    @Transactional
    public PropertyDto verifyProperty(UUID id, boolean verified) {
        Property p = propertyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Property not found: " + id));
        p.setIsVerified(verified);
        return mapToDto(propertyRepository.save(p));
    }

    @Transactional
    public void deleteProperty(UUID id, String username) {
        Property p = propertyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Property not found: " + id));

        User caller = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (caller.getRole() != User.Role.ADMIN &&
                !p.getOwner().getUsername().equals(username)) {
            throw new AccessDeniedException("You don't have permission to delete this property");
        }

        propertyRepository.delete(p);
    }

    // ── private helpers ───────────────────────────────────────────────────

    private String serialisePg(PropertyRequest req) {
        if (req.getPgDetails() == null) return null;
        try { return objectMapper.writeValueAsString(req.getPgDetails()); }
        catch (JsonProcessingException e) { return null; }
    }

    private List<String> orEmpty(List<String> list) {
        return list != null ? list : new ArrayList<>();
    }

    private List<OwnerStatsDto.MonthRevenue> buildRevenueByMonth(BigDecimal monthly) {
        List<OwnerStatsDto.MonthRevenue> result = new ArrayList<>();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MMM yyyy");
        LocalDateTime now = LocalDateTime.now();
        for (int i = 5; i >= 0; i--) {
            result.add(new OwnerStatsDto.MonthRevenue(now.minusMonths(i).format(fmt), monthly));
        }
        return result;
    }

    public PropertyDto mapToDto(Property p) {
        String ownerName = p.getOwner().getFullName();
        if (ownerName == null || ownerName.isBlank()) ownerName = p.getOwner().getUsername();

        return PropertyDto.builder()
                .id(p.getId())
                .title(p.getTitle())
                .description(p.getDescription())
                .type(p.getType())
                .city(p.getCity())
                .locality(p.getLocality())
                .landmark(p.getLandmark())
                .price(p.getPrice())
                .priceUnit(p.getPriceUnit())
                .beds(p.getBeds())
                .baths(p.getBaths())
                .squareFeet(p.getSquareFeet())
                .deposit(p.getDeposit())
                .negotiable(p.getNegotiable())
                .furnishing(p.getFurnishing())
                .parking(p.getParking())
                .availableFrom(p.getAvailableFrom())
                .preferredTenants(p.getPreferredTenants())
                .facing(p.getFacing())
                .floor(p.getFloor())
                .totalFloors(p.getTotalFloors())
                .propertyAge(p.getPropertyAge())
                .balcony(p.getBalcony())
                .isFeatured(p.getIsFeatured())
                .isVerified(p.getIsVerified())
                .images(p.getImages())
                .videos(p.getVideos())
                .amenities(p.getAmenities())
                .ownerId(p.getOwner().getId())
                .ownerName(ownerName)
                .contactNumber(p.getContactNumber())
                .status(p.getStatus())
                .pgDetails(p.getPgDetails())
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }
}