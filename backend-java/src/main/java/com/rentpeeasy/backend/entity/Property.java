package com.rentpeeasy.backend.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "properties")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class Property {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PropertyType type;

    @Column(nullable = false)
    private String city;

    @Column(nullable = false)
    private String locality;

    @Column(name = "sub_area")
    private String subArea;

    @Column(name = "location_sub_area_id")
    private Long locationSubAreaId;

    private String landmark;

    @Column(nullable = false)
    private BigDecimal price;

    @Column(name = "price_unit")
    @Builder.Default
    private String priceUnit = "month";

    private Integer beds;
    private Integer baths;

    @Column(name = "bhk_type")
    private String bhkType;

    @Column(name = "square_feet")
    private Integer squareFeet;

    // ── Extended rental fields ────────────────────────────────────────────
    private BigDecimal deposit;
    private Boolean negotiable;

    @Enumerated(EnumType.STRING)
    private FurnishingType furnishing;

    @Enumerated(EnumType.STRING)
    private ParkingType parking;

    @Column(name = "available_from")
    private LocalDate availableFrom;

    private String facing;
    private Integer floor;

    @Column(name = "total_floors")
    private Integer totalFloors;

    @Column(name = "property_age")
    private String propertyAge;

    private Integer balcony;

    @ElementCollection
    @CollectionTable(name = "property_preferred_tenants",
            joinColumns = @JoinColumn(name = "property_id"))
    @Column(name = "tenant_type")
    @Builder.Default
    private List<String> preferredTenants = new ArrayList<>();

    // ── Flags ─────────────────────────────────────────────────────────────
    @Column(name = "is_featured")
    @Builder.Default
    private Boolean isFeatured = false;

    @Column(name = "is_verified")
    @Builder.Default
    private Boolean isVerified = false;

    // ── Media ─────────────────────────────────────────────────────────────
    @ElementCollection
    @CollectionTable(name = "property_images",
            joinColumns = @JoinColumn(name = "property_id"))
    @Column(name = "image_url")
    @Builder.Default
    private List<String> images = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "property_videos",
            joinColumns = @JoinColumn(name = "property_id"))
    @Column(name = "video_url")
    @Builder.Default
    private List<String> videos = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "property_amenities",
            joinColumns = @JoinColumn(name = "property_id"))
    @Column(name = "amenity")
    @Builder.Default
    private List<String> amenities = new ArrayList<>();

    // ── Relations ─────────────────────────────────────────────────────────
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(name = "contact_number")
    private String contactNumber;

    @Column(nullable = false)
    @Builder.Default
    private String status = "AVAILABLE";

    /** PG-specific details serialised as a JSON string. */
    @Column(name = "pg_details", columnDefinition = "TEXT")
    private String pgDetails;

    /** Tiffin/food service available — non-PG (flat/room) listings only;
     *  PG listings already have their own mealsIncluded inside pgDetails. */
    @Column(name = "food_available")
    @Builder.Default
    private Boolean foodAvailable = false;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // ── Enums ─────────────────────────────────────────────────────────────
    public enum PropertyType {
        PG, ROOM, APARTMENT, FLAT, VILLA, COMMERCIAL, FLATMATES
    }

    public enum FurnishingType {
        FULLY, SEMI, UNFURNISHED
    }

    public enum ParkingType {
        BIKE, CAR, BOTH, NONE
    }
}