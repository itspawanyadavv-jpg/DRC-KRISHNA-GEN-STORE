package com.drc.genstore.service;

import com.drc.genstore.dto.admin.AnalyticsResponse;
import com.drc.genstore.dto.admin.CustomerSummaryResponse;
import com.drc.genstore.dto.admin.DashboardResponse;

import java.util.List;

public interface AdminDashboardService {
    DashboardResponse getDashboard();
    List<CustomerSummaryResponse> getCustomers();
    AnalyticsResponse getAnalytics();
}
