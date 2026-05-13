package com.soms.backend.member;

import com.soms.backend.domain.Records.AuditLog;
import com.soms.backend.domain.Records.AttendanceRanking;
import com.soms.backend.domain.Records.Event;
import com.soms.backend.domain.Records.Organization;
import com.soms.backend.domain.UserRole;
import com.soms.backend.admin.AuditLogService;
import com.soms.backend.admin.AdminEventService;
import com.soms.backend.admin.AdminOrganizationService;
import com.soms.backend.admin.AttendanceAnalyticsService;
import com.soms.backend.service.DemoDataService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/member")
public class MemberController {
    private final DemoDataService demoDataService;
    private final AdminEventService adminEventService;
    private final AdminOrganizationService adminOrganizationService;
    private final AttendanceAnalyticsService attendanceAnalyticsService;
    private final AuditLogService auditLogService;

    public MemberController(
            DemoDataService demoDataService,
            AdminEventService adminEventService,
            AdminOrganizationService adminOrganizationService,
            AttendanceAnalyticsService attendanceAnalyticsService,
            AuditLogService auditLogService
    ) {
        this.demoDataService = demoDataService;
        this.adminEventService = adminEventService;
        this.adminOrganizationService = adminOrganizationService;
        this.attendanceAnalyticsService = attendanceAnalyticsService;
        this.auditLogService = auditLogService;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        return demoDataService.dashboard(UserRole.MEMBER);
    }

    @GetMapping("/organizations")
    public List<Organization> organizations() {
        return adminOrganizationService.findAll();
    }

    @GetMapping("/events")
    public List<Event> events() {
        return adminEventService.findAll();
    }

    @GetMapping("/events/{id}")
    public Event event(@PathVariable String id) {
        return adminEventService.findById(id);
    }

    @GetMapping("/attendance")
    public List<AttendanceRanking> attendance() {
        return attendanceAnalyticsService.organizationRankings();
    }

    @GetMapping("/portal")
    public Map<String, Object> portal() {
        return demoDataService.portal();
    }

    @GetMapping("/activity")
    public List<AuditLog> activity(Authentication authentication) {
        return auditLogService.findForUser(authentication.getName());
    }
}
