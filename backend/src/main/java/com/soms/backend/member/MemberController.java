package com.soms.backend.member;

import com.soms.backend.domain.Records.Activity;
import com.soms.backend.domain.Records.AttendanceRanking;
import com.soms.backend.domain.Records.Event;
import com.soms.backend.domain.Records.Organization;
import com.soms.backend.domain.UserRole;
import com.soms.backend.service.DemoDataService;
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

    public MemberController(DemoDataService demoDataService) {
        this.demoDataService = demoDataService;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        return demoDataService.dashboard(UserRole.MEMBER);
    }

    @GetMapping("/organizations")
    public List<Organization> organizations() {
        return demoDataService.memberOrganizations();
    }

    @GetMapping("/events")
    public List<Event> events() {
        return demoDataService.memberEvents();
    }

    @GetMapping("/events/{id}")
    public Event event(@PathVariable String id) {
        return demoDataService.memberEvents().stream()
                .filter(event -> event.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Event not found"));
    }

    @GetMapping("/attendance")
    public List<AttendanceRanking> attendance() {
        return demoDataService.attendanceRankings();
    }

    @GetMapping("/portal")
    public Map<String, Object> portal() {
        return demoDataService.portal();
    }

    @GetMapping("/activity")
    public List<Activity> activity() {
        return demoDataService.activities();
    }
}
