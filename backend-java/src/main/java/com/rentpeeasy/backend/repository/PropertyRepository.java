package com.rentpeeasy.backend.repository;

import com.rentpeeasy.backend.entity.Property;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface PropertyRepository extends JpaRepository<Property, UUID> {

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
                LIKE LOWER(CONCAT('%', :cityOrLocality, '%'))
            OR LOWER(p.locality)
                LIKE LOWER(CONCAT('%', :cityOrLocality, '%'))
        )
        AND (:type IS NULL OR p.type = :type)
        AND (:minPrice IS NULL OR p.price >= :minPrice)
        AND (:maxPrice IS NULL OR p.price <= :maxPrice)
    """)
    List<Property> searchProperties(
            @Param("cityOrLocality") String cityOrLocality,
            @Param("type") Property.PropertyType type,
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
    """)
    List<Property> fullTextSearch(
            @Param("q") String q
    );
}