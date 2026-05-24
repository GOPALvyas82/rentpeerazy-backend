package com.rentpeeasy.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OwnerStatsDto {
    private long totalListings;
    private long activeListings;
    private long rentedListings;
    private BigDecimal monthlyRevenue;
    private List<MonthRevenue> revenueByMonth;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MonthRevenue {
        private String month;
        private BigDecimal amount;
    }
}