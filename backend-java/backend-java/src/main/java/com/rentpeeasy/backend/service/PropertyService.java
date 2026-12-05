package com.rentpeeasy.backend.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rentpeeasy.backend.dto.OwnerStatsDto;
import com.rentpeeasy.backend.dto.PropertyDto;
import com.rentpeeasy.backend.dto.PropertyRequest;
import com.rentpeeasy.backend.entity.Property;
import com.rentpeeasy.backend.entity.User;
import com.rentpeeasy.backend.exception.EmailNotVerifiedException;
import com.rentpeeasy.backend.exception.ResourceNotFoundException;
import com.rentpeeasy.backend.repository.PropertyRepository;
import com.rentpeeasy.backend.repository.UserRepository;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import com.rentpeeasy.backend.dto.LocationSelectionDto;
import com.rentpeeasy.backend.entity.LocationArea;
import com.rentpeeasy.backend.entity.LocationCity;
import com.rentpeeasy.backend.entity.LocationState;
import com.rentpeeasy.backend.entity.LocationSubArea;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;

@Service
@RequiredArgsConstructor
public class PropertyService {

    private final PropertyRepository propertyRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;
    private final LocationService locationService;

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
            Long stateId,
            Long cityId,
            Long areaId,
            Long subAreaId,
            String city,
            String type,
            List<String> types,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            String q,
            String bhkType,
            List<String> bhkTypes,
            List<String> furnishing,
            List<String> parking,
            List<String> tenants,
            List<String> pets,
            List<String> food,
            List<String> drinking,
            List<String> priceUnits,
            List<String> security,
            List<String> pgFor,
            List<String> sharing,
            Boolean verifiedOnly,
            Boolean premiumOnly,
            String sort
    ) {
        Specification<Property> specification = buildPropertySpecification(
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
                premiumOnly
        );

        return propertyRepository
                .findAll(specification, resolveSort(sort))
                .stream()
                .map(this::mapToDto)
                .toList();
    }

    private Sort resolveSort(String sort) {
        if (sort == null || sort.isBlank()) {
            return Sort.by(Sort.Direction.DESC, "createdAt");
        }

        return switch (sort.toLowerCase(Locale.ROOT)) {
            case "price_asc" -> Sort.by(Sort.Direction.ASC, "price");
            case "price_desc" -> Sort.by(Sort.Direction.DESC, "price");
            case "newest" -> Sort.by(Sort.Direction.DESC, "createdAt");
            default -> Sort.by(Sort.Direction.DESC, "createdAt");
        };
    }

    private Specification<Property> buildPropertySpecification(
            Long stateId,
            Long cityId,
            Long areaId,
            Long subAreaId,
            String city,
            String type,
            List<String> types,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            String q,
            String bhkType,
            List<String> bhkTypes,
            List<String> furnishing,
            List<String> parking,
            List<String> tenants,
            List<String> pets,
            List<String> food,
            List<String> drinking,
            List<String> priceUnits,
            List<String> security,
            List<String> pgFor,
            List<String> sharing,
            Boolean verifiedOnly,
            Boolean premiumOnly
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            query.distinct(true);

            if (
                    stateId != null ||
                            cityId != null ||
                            areaId != null ||
                            subAreaId != null
            ) {
                Subquery<Long> locationQuery = query.subquery(Long.class);

                Root<LocationSubArea> subAreaRoot =
                        locationQuery.from(LocationSubArea.class);

                Root<LocationArea> areaRoot =
                        locationQuery.from(LocationArea.class);

                Root<LocationCity> cityRoot =
                        locationQuery.from(LocationCity.class);

                Root<LocationState> stateRoot =
                        locationQuery.from(LocationState.class);

                List<Predicate> locationPredicates = new ArrayList<>();

                locationPredicates.add(
                        cb.equal(
                                subAreaRoot.get("areaId"),
                                areaRoot.get("id")
                        )
                );

                locationPredicates.add(
                        cb.equal(
                                areaRoot.get("cityId"),
                                cityRoot.get("id")
                        )
                );

                locationPredicates.add(
                        cb.equal(
                                cityRoot.get("stateId"),
                                stateRoot.get("id")
                        )
                );

                if (stateId != null) {
                    locationPredicates.add(
                            cb.equal(stateRoot.get("id"), stateId)
                    );
                }

                if (cityId != null) {
                    locationPredicates.add(
                            cb.equal(cityRoot.get("id"), cityId)
                    );
                }

                if (areaId != null) {
                    locationPredicates.add(
                            cb.equal(areaRoot.get("id"), areaId)
                    );
                }

                if (subAreaId != null) {
                    locationPredicates.add(
                            cb.equal(subAreaRoot.get("id"), subAreaId)
                    );
                }

                locationQuery
                        .select(subAreaRoot.<Long>get("id"))
                        .where(
                                locationPredicates.toArray(
                                        new Predicate[0]
                                )
                        );

                predicates.add(
                        root.<Long>get("locationSubAreaId")
                                .in(locationQuery)
                );
            }

            String searchText = firstNonBlank(q, city);

            if (searchText != null) {
                String pattern = likePattern(searchText);

                predicates.add(
                        cb.or(
                                cb.like(
                                        cb.lower(root.get("city")),
                                        pattern
                                ),
                                cb.like(
                                        cb.lower(root.get("locality")),
                                        pattern
                                ),
                                cb.like(
                                        cb.lower(root.get("subArea")),
                                        pattern
                                ),
                                cb.like(
                                        cb.lower(root.get("landmark")),
                                        pattern
                                ),
                                cb.like(
                                        cb.lower(root.get("title")),
                                        pattern
                                )
                        )
                );
            }

            List<Property.PropertyType> propertyTypes =
                    parsePropertyTypes(type, types);

            if (!propertyTypes.isEmpty()) {
                predicates.add(
                        root.get("type").in(propertyTypes)
                );
            }

            if (minPrice != null) {
                predicates.add(
                        cb.greaterThanOrEqualTo(
                                root.get("price"),
                                minPrice
                        )
                );
            }

            if (maxPrice != null) {
                predicates.add(
                        cb.lessThanOrEqualTo(
                                root.get("price"),
                                maxPrice
                        )
                );
            }

            List<String> allBhkTypes =
                    mergeValues(bhkType, bhkTypes);

            if (!allBhkTypes.isEmpty()) {
                predicates.add(
                        root.get("bhkType").in(allBhkTypes)
                );
            }

            List<Property.FurnishingType> furnishingTypes =
                    parseFurnishingTypes(furnishing);

            if (!furnishingTypes.isEmpty()) {
                predicates.add(
                        root.get("furnishing").in(furnishingTypes)
                );
            }

            List<Property.ParkingType> parkingTypes =
                    parseParkingTypes(parking);

            if (!parkingTypes.isEmpty()) {
                predicates.add(
                        root.get("parking").in(parkingTypes)
                );
            }

            if (hasValues(priceUnits)) {
                predicates.add(
                        root.get("priceUnit").in(priceUnits)
                );
            }

            if (Boolean.TRUE.equals(verifiedOnly)) {
                predicates.add(
                        cb.isTrue(root.get("isVerified"))
                );
            }

            if (Boolean.TRUE.equals(premiumOnly)) {
                predicates.add(
                        cb.isTrue(root.get("isFeatured"))
                );
            }

            if (hasValues(tenants)) {
                predicates.add(
                        hasAnyElement(
                                cb,
                                query,
                                root,
                                "preferredTenants",
                                tenants
                        )
                );
            }

            if (hasValues(pets)) {
                predicates.add(
                        hasAnyElement(
                                cb,
                                query,
                                root,
                                "amenities",
                                mapPetsToAmenities(pets)
                        )
                );
            }

            if (hasValues(food)) {
                predicates.add(
                        hasAnyElement(
                                cb,
                                query,
                                root,
                                "amenities",
                                food
                        )
                );
            }

            if (hasValues(drinking)) {
                predicates.add(
                        hasAnyElement(
                                cb,
                                query,
                                root,
                                "amenities",
                                mapDrinkingToAmenities(drinking)
                        )
                );
            }

            if (hasValues(security)) {
                predicates.add(
                        hasAnyElement(
                                cb,
                                query,
                                root,
                                "amenities",
                                security
                        )
                );
            }

            if (hasValues(pgFor)) {
                predicates.add(
                        cb.equal(
                                root.get("type"),
                                Property.PropertyType.PG
                        )
                );

                predicates.add(
                        pgDetailsContainsAny(
                                cb,
                                root,
                                "pgFor",
                                pgFor
                        )
                );
            }

            if (hasValues(sharing)) {
                predicates.add(
                        cb.equal(
                                root.get("type"),
                                Property.PropertyType.PG
                        )
                );

                predicates.add(
                        pgDetailsContainsAny(
                                cb,
                                root,
                                "sharingTypes",
                                sharing
                        )
                );
            }

            return cb.and(
                    predicates.toArray(new Predicate[0])
            );
        };
    }

    private Predicate hasAnyElement(
            CriteriaBuilder cb,
            CriteriaQuery<?> query,
            Root<Property> root,
            String collectionName,
            List<String> values
    ) {
        Subquery<UUID> subquery = query.subquery(UUID.class);
        Root<Property> subRoot = subquery.from(Property.class);
        var elementJoin = subRoot.join(collectionName);

        subquery.select(subRoot.get("id"))
                .where(
                        cb.equal(subRoot.get("id"), root.get("id")),
                        elementJoin.in(values)
                );

        return cb.exists(subquery);
    }

    private Predicate pgDetailsContainsAny(
            CriteriaBuilder cb,
            Root<Property> root,
            String jsonKey,
            List<String> values
    ) {
        var pgDetails = cb.lower(root.get("pgDetails"));
        List<Predicate> matches = values.stream()
                .filter(value -> value != null && !value.isBlank())
                .map(value -> {
                    String normalisedValue = value.toLowerCase(Locale.ROOT).trim();
                    if ("colive".equals(normalisedValue)) {
                        return cb.or(
                                cb.like(pgDetails, "%\"" + jsonKey.toLowerCase(Locale.ROOT) + "\"%colive%"),
                                cb.like(pgDetails, "%\"" + jsonKey.toLowerCase(Locale.ROOT) + "\"%coliving%")
                        );
                    }
                    return cb.like(
                            pgDetails,
                            "%\"" + jsonKey.toLowerCase(Locale.ROOT) + "\"%" + normalisedValue + "%"
                    );
                })
                .toList();

        return cb.or(matches.toArray(new Predicate[0]));
    }

    private List<String> mapPetsToAmenities(List<String> pets) {
        return pets.stream()
                .map(value -> "Allowed".equalsIgnoreCase(value) ? "Pets Allowed" : "Pets Not Allowed")
                .toList();
    }

    private List<String> mapDrinkingToAmenities(List<String> drinking) {
        return drinking.stream()
                .map(value -> "Allowed".equalsIgnoreCase(value) ? "Drinking Allowed" : "Drinking Not Allowed")
                .toList();
    }

    private List<Property.PropertyType> parsePropertyTypes(String type, List<String> types) {
        return mergeValues(type, types).stream()
                .map(this::parsePropertyType)
                .flatMap(Optional::stream)
                .toList();
    }

    private List<Property.FurnishingType> parseFurnishingTypes(List<String> values) {
        if (!hasValues(values)) return List.of();

        return values.stream()
                .map(value -> parseEnum(Property.FurnishingType.class, value))
                .flatMap(Optional::stream)
                .toList();
    }

    private List<Property.ParkingType> parseParkingTypes(List<String> values) {
        if (!hasValues(values)) return List.of();

        return values.stream()
                .map(value -> parseEnum(Property.ParkingType.class, value))
                .flatMap(Optional::stream)
                .toList();
    }

    private <E extends Enum<E>> Optional<E> parseEnum(Class<E> enumType, String value) {
        if (value == null || value.isBlank()) return Optional.empty();

        try {
            return Optional.of(Enum.valueOf(enumType, value.toUpperCase(Locale.ROOT)));
        } catch (IllegalArgumentException e) {
            return Optional.empty();
        }
    }

    private List<String> mergeValues(String singleValue, List<String> values) {
        List<String> merged = new ArrayList<>();
        if (singleValue != null && !singleValue.isBlank()) {
            merged.add(singleValue);
        }
        if (values != null) {
            values.stream()
                    .filter(value -> value != null && !value.isBlank())
                    .forEach(merged::add);
        }
        return merged;
    }

    private boolean hasValues(List<String> values) {
        return values != null && values.stream().anyMatch(value -> value != null && !value.isBlank());
    }

    private String firstNonBlank(String first, String second) {
        if (first != null && !first.isBlank()) return first.trim();
        if (second != null && !second.isBlank()) return second.trim();
        return null;
    }

    private String likePattern(String value) {
        return "%" + value.trim().toLowerCase(Locale.ROOT) + "%";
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

        if (!Boolean.TRUE.equals(owner.getEmailVerified())) {
            throw new EmailNotVerifiedException(owner.getEmail());
        }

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

    private Optional<Property.PropertyType> parsePropertyType(String type) {
        return parseEnum(Property.PropertyType.class, type);
    }

    private void applyRequest(
            Property property,
            PropertyRequest req
    ) {

        property.setTitle(req.getTitle());
        property.setDescription(req.getDescription());

        property.setType(req.getType());

        property.setType(req.getType());

        var location = locationService.resolveSelection(
                req.getSubAreaId()
        );

        property.setCity(location.cityName());
        property.setLocality(location.areaName());
        property.setSubArea(location.subAreaName());
        property.setLocationSubAreaId(location.subAreaId());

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

        property.setFoodAvailable(
                Boolean.TRUE.equals(req.getFoodAvailable())
        );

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

        String ownerName = Optional.ofNullable(owner.getFullName())
                .filter(name -> !name.isBlank())
                .orElse(owner.getUsername());

        LocationSelectionDto location =
                property.getLocationSubAreaId() != null
                        ? locationService.resolveSelection(
                        property.getLocationSubAreaId()
                )
                        : null;

        return PropertyDto.builder()
                .id(property.getId())
                .title(property.getTitle())
                .description(property.getDescription())
                .type(property.getType())

                .state(location != null ? location.stateName() : null)
                .stateId(location != null ? location.stateId() : null)

                .city(
                        location != null
                                ? location.cityName()
                                : property.getCity()
                )
                .cityId(location != null ? location.cityId() : null)

                .locality(
                        location != null
                                ? location.areaName()
                                : property.getLocality()
                )
                .areaId(location != null ? location.areaId() : null)

                .subArea(
                        location != null
                                ? location.subAreaName()
                                : property.getSubArea()
                )
                .subAreaId(
                        location != null
                                ? location.subAreaId()
                                : property.getLocationSubAreaId()
                )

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
                .foodAvailable(property.getFoodAvailable())
                .pgDetails(property.getPgDetails())
                .createdAt(property.getCreatedAt())
                .updatedAt(property.getUpdatedAt())
                .build();
    }
}