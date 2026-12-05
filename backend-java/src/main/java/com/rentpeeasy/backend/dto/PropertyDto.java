package com.rentpeeasy.backend.dto;

import com.rentpeeasy.backend.entity.Property;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PropertyDto {
    private UUID id;
    private String title;
    private String description;
    private Property.PropertyType type;
    private String city;
    private String locality;
    private String subArea;
    private Long subAreaId;
    private String landmark;
    private BigDecimal price;
    private String priceUnit;
    private Integer beds;
    private Integer baths;
    private Integer squareFeet;

    // Extended fields
    private BigDecimal deposit;
    private Boolean negotiable;
    private Property.FurnishingType furnishing;
    private Property.ParkingType parking;
    private LocalDate availableFrom;
    private List<String> preferredTenants;
    private String facing;
    private Integer floor;
    private Integer totalFloors;
    private String propertyAge;
    private Integer balcony;
    private String bhkType;
    private Boolean isFeatured;
    private Boolean isVerified;
    private List<String> images;
    private List<String> videos;
    private List<String> amenities;
    private UUID ownerId;
    private String ownerName;
    private String contactNumber;
    private String status;
    private Boolean foodAvailable;
    private String pgDetails;   // raw JSON — frontend parses
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private String state;
    private Long stateId;
    private Long cityId;
    private Long areaId;
}