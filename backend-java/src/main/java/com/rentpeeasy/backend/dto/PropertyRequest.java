package com.rentpeeasy.backend.dto;

import com.rentpeeasy.backend.entity.Property;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PropertyRequest {

    @NotBlank(message = "Title is required")
    private String title;

    private String description;

    @NotNull(message = "Property type is required")
    private Property.PropertyType type;

    private String city;

    private String locality;

    @NotNull(message = "Sub-area selection is required")
    private Long subAreaId;

    private String landmark;

    @NotNull(message = "Price is required")
    @Positive(message = "Price must be positive")
    private BigDecimal price;

    private String priceUnit;
    private Integer beds;
    private String bhkType;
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

    private Boolean isFeatured;
    private Boolean isVerified;
    private List<String> images;
    private List<String> videos;
    private List<String> amenities;
    private String contactNumber;
    private String status;

    /** Tiffin/food service available — non-PG listings only. */
    private Boolean foodAvailable;

    // PG-specific details
    private PgDetailsRequest pgDetails;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PgDetailsRequest {
        private String pgFor;             // BOYS | GIRLS | ANYONE
        private Integer totalBeds;
        private Integer availableBeds;
        private List<String> sharingTypes;
        private BigDecimal rentSingle;
        private BigDecimal rentDouble;
        private BigDecimal rentTriple;
        private BigDecimal rentFour;
        private BigDecimal rentDorm;
        private String noticePeriod;
        private Boolean attachedBathroom;
        private Boolean acRooms;
        private Boolean mealsIncluded;
        private List<String> mealTimes;
        private Boolean vegOnly;
        private String gateClosing;
        private Boolean smokingAllowed;
        private Boolean drinkingAllowed;
        private Boolean guestsAllowed;
        private Boolean oppositeSex;
    }
}