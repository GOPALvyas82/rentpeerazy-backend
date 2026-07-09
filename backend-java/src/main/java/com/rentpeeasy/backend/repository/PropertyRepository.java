package com.rentpeeasy.backend.repository;

import com.rentpeeasy.backend.entity.Property;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface PropertyRepository extends JpaRepository<Property, UUID>, JpaSpecificationExecutor<Property> {

    List<Property> findByIsFeaturedTrue();

    List<Property> findByOwnerId(UUID ownerId);

    List<Property> findByOwnerUsername(String username);

    long countByOwnerUsername(String username);

    long countByOwnerUsernameAndStatus(String username, String status);

    @Query("""
        SELECT COALESCE(SUM(p.price), 0)
        FROM Property p
        WHERE p.owner.username = :username
        AND p.status = 'RENTED'
    """)
    BigDecimal sumMonthlyRevenueByOwner(
            @Param("username") String username
    );

    long countByIsVerifiedFalse();

    long countByStatus(String status);



    @Query("""
        SELECT p
        FROM Property p
        WHERE
        (
            :cityOrLocality IS NULL
            OR LOWER(p.city)
                LIKE LOWER(CONCAT('%', CAST(:cityOrLocality AS string), '%'))
            OR LOWER(p.locality)
                LIKE LOWER(CONCAT('%', CAST(:cityOrLocality AS string), '%'))
            OR LOWER(p.landmark)
                LIKE LOWER(CONCAT('%', CAST(:cityOrLocality AS string), '%'))
        )
        AND (:type IS NULL OR p.type = :type)
        AND (:minPrice IS NULL OR p.price >= :minPrice)
        AND (:maxPrice IS NULL OR p.price <= :maxPrice)
        AND (:bhkType IS NULL OR p.bhkType = CAST(:bhkType AS string))
    """)
    List<Property> searchProperties(
            @Param("cityOrLocality") String city,
            @Param("type") Property.PropertyType type,
            @Param("bhkType") String bhkType,
            @Param("minPrice") BigDecimal minPrice,
            @Param("maxPrice") BigDecimal maxPrice
    );



    @Query("""
        SELECT p
        FROM Property p
        WHERE
            LOWER(p.title)
                LIKE LOWER(CONCAT('%', :q, '%'))
            OR
            LOWER(p.locality)
                LIKE LOWER(CONCAT('%', :q, '%'))
            OR
            LOWER(p.landmark)
                LIKE LOWER(CONCAT('%', :q, '%'))
    """)
    List<Property> fullTextSearch(
            @Param("q") String q
    );
}