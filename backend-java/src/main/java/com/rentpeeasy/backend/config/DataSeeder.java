package com.rentpeeasy.backend.config;

import com.rentpeeasy.backend.entity.Property;
import com.rentpeeasy.backend.entity.User;
import com.rentpeeasy.backend.repository.PropertyRepository;
import com.rentpeeasy.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PropertyRepository propertyRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        boolean usersEmpty = userRepository.count() == 0;
        boolean propertiesEmpty = propertyRepository.count() == 0;

        if (!usersEmpty && !propertiesEmpty) {
            log.info("Database already contains users and properties. Skipping seeding.");
            return;
        }

        log.info("Seeding database with sample data (usersEmpty={}, propertiesEmpty={})", usersEmpty, propertiesEmpty);

        if (usersEmpty) {
            seedUsers();
        }

        if (propertiesEmpty) {
            seedProperties();
        }

        log.info("Database seeding completed!");
    }

    private void seedUsers() {
        List<User> users = Arrays.asList(
            User.builder()
                .username("admin")
                .email("admin@rentpeeasy.com")
                .password(passwordEncoder.encode("admin123"))
                .fullName("Admin User")
                .phoneNumber("919876543210")
                .role(User.Role.ADMIN)
                .enabled(true)
                .build(),
            
            User.builder()
                .username("john")
                .email("john@example.com")
                .password(passwordEncoder.encode("john123"))
                .fullName("John Doe")
                .phoneNumber("919876543211")
                .role(User.Role.OWNER)
                .enabled(true)
                .build(),
            
            User.builder()
                .username("sarah")
                .email("sarah@example.com")
                .password(passwordEncoder.encode("sarah123"))
                .fullName("Sarah Smith")
                .phoneNumber("919876543212")
                .role(User.Role.OWNER)
                .enabled(true)
                .build(),
            
            User.builder()
                .username("demo")
                .email("demo@rentpeeasy.com")
                .password(passwordEncoder.encode("demo123"))
                .fullName("Demo User")
                .phoneNumber("919876543213")
                .role(User.Role.USER)
                .enabled(true)
                .build()
        );

        userRepository.saveAll(users);
        log.info("Seeded {} users", users.size());
    }

    private void seedProperties() {
        User john = userRepository.findByUsername("john").orElseThrow();
        User sarah = userRepository.findByUsername("sarah").orElseThrow();

        List<Property> properties = Arrays.asList(
            // John's Properties
            Property.builder()
                .title("Luxury 3BHK Apartment in Koramangala")
                .description("Spacious 3BHK apartment with modern amenities, prime location near tech parks")
                .type(Property.PropertyType.APARTMENT)
                .city("Bangalore")
                .locality("Koramangala")
                .price(new BigDecimal("35000"))
                .priceUnit("month")
                .beds(3)
                .baths(3)
                .squareFeet(1800)
                .isFeatured(true)
                .isVerified(true)
                .images(Arrays.asList(
                    "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800",
                    "https://images.unsplash.com/photo-1502672260066-6bc35f0af07e?w=800"
                ))
                .amenities(Arrays.asList("Parking", "Gym", "Swimming Pool", "24/7 Security", "Power Backup"))
                .owner(john)
                .contactNumber("919876543211")
                .status("AVAILABLE")
                .build(),

            Property.builder()
                .title("Cozy 2BHK Flat in Indiranagar")
                .description("Well-maintained 2BHK flat, close to metro station and shopping centers")
                .type(Property.PropertyType.FLAT)
                .city("Bangalore")
                .locality("Indiranagar")
                .price(new BigDecimal("28000"))
                .priceUnit("month")
                .beds(2)
                .baths(2)
                .squareFeet(1200)
                .isFeatured(true)
                .isVerified(true)
                .images(Arrays.asList(
                    "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800"
                ))
                .amenities(Arrays.asList("Parking", "Security", "Power Backup", "Water Supply"))
                .owner(john)
                .contactNumber("919876543211")
                .status("AVAILABLE")
                .build(),

            Property.builder()
                .title("Premium PG for Working Professionals")
                .description("Fully furnished PG with food, WiFi, and all amenities included")
                .type(Property.PropertyType.PG)
                .city("Bangalore")
                .locality("HSR Layout")
                .price(new BigDecimal("12000"))
                .priceUnit("month")
                .beds(1)
                .baths(1)
                .squareFeet(200)
                .isFeatured(false)
                .isVerified(true)
                .images(Arrays.asList(
                    "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800"
                ))
                .amenities(Arrays.asList("WiFi", "Food", "Laundry", "AC", "TV"))
                .owner(john)
                .contactNumber("919876543211")
                .status("AVAILABLE")
                .build(),

            // Sarah's Properties
            Property.builder()
                .title("Spacious 4BHK Villa in Whitefield")
                .description("Independent villa with garden, perfect for families")
                .type(Property.PropertyType.VILLA)
                .city("Bangalore")
                .locality("Whitefield")
                .price(new BigDecimal("75000"))
                .priceUnit("month")
                .beds(4)
                .baths(4)
                .squareFeet(3000)
                .isFeatured(true)
                .isVerified(true)
                .images(Arrays.asList(
                    "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800",
                    "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800"
                ))
                .amenities(Arrays.asList("Garden", "Parking", "Security", "Power Backup", "Modular Kitchen"))
                .owner(sarah)
                .contactNumber("919876543212")
                .status("AVAILABLE")
                .build(),

            Property.builder()
                .title("Commercial Space in MG Road")
                .description("Prime commercial space ideal for office or retail")
                .type(Property.PropertyType.COMMERCIAL)
                .city("Bangalore")
                .locality("MG Road")
                .price(new BigDecimal("150000"))
                .priceUnit("month")
                .beds(0)
                .baths(2)
                .squareFeet(2500)
                .isFeatured(true)
                .isVerified(true)
                .images(Arrays.asList(
                    "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800"
                ))
                .amenities(Arrays.asList("Parking", "Elevator", "24/7 Security", "Power Backup", "Cafeteria"))
                .owner(sarah)
                .contactNumber("919876543212")
                .status("AVAILABLE")
                .build(),

            Property.builder()
                .title("Budget 1BHK in Electronic City")
                .description("Affordable 1BHK apartment for working professionals")
                .type(Property.PropertyType.APARTMENT)
                .city("Bangalore")
                .locality("Electronic City")
                .price(new BigDecimal("15000"))
                .priceUnit("month")
                .beds(1)
                .baths(1)
                .squareFeet(600)
                .isFeatured(false)
                .isVerified(true)
                .images(Arrays.asList(
                    "https://images.unsplash.com/photo-1502672260066-6bc35f0af07e?w=800"
                ))
                .amenities(Arrays.asList("Parking", "Security", "Water Supply"))
                .owner(sarah)
                .contactNumber("919876543212")
                .status("AVAILABLE")
                .build(),

            Property.builder()
                .title("Student Friendly Room in BTM Layout")
                .description("Affordable single room perfect for students and interns")
                .type(Property.PropertyType.ROOM)
                .city("Bangalore")
                .locality("BTM Layout")
                .price(new BigDecimal("8000"))
                .priceUnit("month")
                .beds(1)
                .baths(1)
                .squareFeet(150)
                .isFeatured(false)
                .isVerified(false)
                .images(Arrays.asList(
                    "https://images.unsplash.com/photo-1540518614846-7eded433c457?w=800"
                ))
                .amenities(Arrays.asList("WiFi", "Shared Kitchen", "Laundry"))
                .owner(sarah)
                .contactNumber("919876543212")
                .status("AVAILABLE")
                .build(),

            Property.builder()
                .title("Penthouse with City View in UB City")
                .description("Luxurious penthouse with stunning city views and premium amenities")
                .type(Property.PropertyType.APARTMENT)
                .city("Bangalore")
                .locality("UB City")
                .price(new BigDecimal("125000"))
                .priceUnit("month")
                .beds(4)
                .baths(5)
                .squareFeet(4000)
                .isFeatured(true)
                .isVerified(true)
                .images(Arrays.asList(
                    "https://images.unsplash.com/photo-1600607687644-aac4c3eac7f4?w=800",
                    "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=800"
                ))
                .amenities(Arrays.asList("Gym", "Swimming Pool", "Parking", "24/7 Security", "Concierge", "Rooftop Garden"))
                .owner(john)
                .contactNumber("919876543211")
                .status("AVAILABLE")
                .build()
        );

        propertyRepository.saveAll(properties);
        log.info("Seeded {} properties", properties.size());
    }
}
