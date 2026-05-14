package com.soms.backend.member;

import com.soms.backend.domain.Records.AuditLog;
import com.soms.backend.domain.Records.AttendanceRanking;
import com.soms.backend.domain.Records.Event;
import com.soms.backend.domain.Records.FeedbackResponse;
import com.soms.backend.domain.Records.FeedbackSubmissionRequest;
import com.soms.backend.domain.Records.JoinRequest;
import com.soms.backend.domain.Records.MemberFeedbackEvent;
import com.soms.backend.domain.Records.MembershipRequest;
import com.soms.backend.domain.Records.Organization;
import com.soms.backend.domain.Records.OrganizationDiscoveryItem;
import com.soms.backend.admin.AuditLogService;
import com.soms.backend.admin.AttendanceAnalyticsService;
import com.soms.backend.dashboard.DashboardService;
import com.soms.backend.feedback.FeedbackService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/member")
public class MemberController {
    private final DashboardService dashboardService;
    private final MembershipRequestService membershipRequestService;
    private final AttendanceAnalyticsService attendanceAnalyticsService;
    private final AuditLogService auditLogService;
    private final FeedbackService feedbackService;

    public MemberController(
            DashboardService dashboardService,
            MembershipRequestService membershipRequestService,
            AttendanceAnalyticsService attendanceAnalyticsService,
            AuditLogService auditLogService,
            FeedbackService feedbackService
    ) {
        this.dashboardService = dashboardService;
        this.membershipRequestService = membershipRequestService;
        this.attendanceAnalyticsService = attendanceAnalyticsService;
        this.auditLogService = auditLogService;
        this.feedbackService = feedbackService;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard(Authentication authentication) {
        return dashboardService.memberDashboard(authentication.getName());
    }

    @GetMapping("/organizations")
    public List<Organization> organizations(Authentication authentication) {
        return dashboardService.memberOrganizations(authentication.getName());
    }

    @GetMapping("/organizations/discover")
    public List<OrganizationDiscoveryItem> discoverOrganizations(Authentication authentication) {
        return membershipRequestService.discoverOrganizations(authentication.getName());
    }

    @GetMapping("/organizations/{id}")
    public Organization organization(@PathVariable String id, Authentication authentication) {
        return dashboardService.memberOrganization(authentication.getName(), id);
    }

    @PostMapping("/organizations/{id}/join-requests")
    public MembershipRequest joinRequest(@PathVariable String id, @RequestBody(required = false) JoinRequest request, Authentication authentication) {
        return membershipRequestService.requestToJoin(authentication.getName(), id, request);
    }

    @GetMapping("/events")
    public List<Event> events(Authentication authentication) {
        return dashboardService.memberEvents(authentication.getName());
    }

    @GetMapping("/events/{id}")
    public Event event(@PathVariable String id, Authentication authentication) {
        return dashboardService.memberEvent(authentication.getName(), id);
    }

    @GetMapping("/attendance")
    public List<AttendanceRanking> attendance() {
        return attendanceAnalyticsService.organizationRankings();
    }

    @GetMapping("/portal")
    public Map<String, Object> portal(Authentication authentication) {
        return dashboardService.memberPortal(authentication.getName());
    }

    @GetMapping("/activity")
    public List<AuditLog> activity(Authentication authentication) {
        return auditLogService.findForUser(authentication.getName());
    }

    @GetMapping("/feedback/events")
    public List<MemberFeedbackEvent> feedbackEvents(Authentication authentication) {
        return feedbackService.memberFeedbackEvents(authentication.getName());
    }

    @PostMapping("/events/{eventId}/feedback")
    public FeedbackResponse submitFeedback(
            @PathVariable String eventId,
            @RequestBody FeedbackSubmissionRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest
    ) {
        FeedbackResponse response = feedbackService.submitFeedback(authentication.getName(), eventId, request);
        auditLogService.record(authentication, "feedback_submit", "event", eventId, "event feedback", httpRequest);
        return response;
    }
}
