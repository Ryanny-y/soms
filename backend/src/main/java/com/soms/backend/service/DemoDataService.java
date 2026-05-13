package com.soms.backend.service;

import com.soms.backend.domain.EventStatus;
import com.soms.backend.domain.Records.Activity;
import com.soms.backend.domain.Records.AttendanceRanking;
import com.soms.backend.domain.Records.Event;
import com.soms.backend.domain.Records.Organization;
import com.soms.backend.domain.Records.User;
import com.soms.backend.domain.UserRole;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class DemoDataService {
    private final List<User> users = List.of(
            new User("admin-juan", "Juan Dela Cruz", "juan.delacruz@qcu.edu.ph", "ADMIN-002", UserRole.ADMIN, null, null, true),
            new User("member-charlotte", "Charlotte Torres", "charlotte.torres@qcu.edu.ph", "24-0022", UserRole.MEMBER, "BSIS", 3, true)
    );

    private final List<Organization> organizations = new ArrayList<>(List.of(
            new Organization("lesit", "QCU - League of Excellent Students in Information Technology", "QCU - LESIT", "QCU - LESIT is an BSIT organization committed to empowering students through service, advocacy, and active collaboration.", "https://api.dicebear.com/9.x/shapes/svg?seed=LESIT", "Academic", "BSIT", null, null, null, null, 27, 22),
            new Organization("awscc", "AWS Cloud Club - QCU", "AWSCC - QCU", "The AWS Cloud Club - QCU is a pioneering student organization that builds cloud computing skills.", "https://api.dicebear.com/9.x/shapes/svg?seed=AWSCC", "Special Interest", null, "Dr. Rhonnel S. Paculanan", "ronnelpaculanan@gmail.com", "Empower students through inclusive educational initiatives.", "A community of passionate cloud learners.", 15, 12),
            new Organization("jpcs", "Junior Philippine Computer Society - QCU", "JPCS - QCU", "The JPCS QCU supports Computer Science students by making learning programming enjoyable.", "https://api.dicebear.com/9.x/shapes/svg?seed=JPCS", "Academic", "BSCS", null, null, null, null, 8, 8),
            new Organization("syvsis", "QCU - Synergy of Young Visionary Students of Information Systems", "QCU - SYVSIS", "QCU - SYVSIS empowers students to innovate, collaborate, and grow as future IS leaders.", "https://api.dicebear.com/9.x/shapes/svg?seed=SYVSIS", "Academic", "BSIS", null, null, null, null, 7, 7),
            new Organization("css", "Creative Student Society", "CSS", "No organization description provided yet.", "https://api.dicebear.com/9.x/shapes/svg?seed=CSS", "Sports/Recreation", null, null, null, null, null, 1, 1)
    ));

    private final List<Event> events = List.of(
            new Event("kiro-agentic", "awscc", "AWS Cloud Club - QCU", "AWSCC - QCU", "https://api.dicebear.com/9.x/shapes/svg?seed=AWSCC", "Kiro Nexus: An Introduction to Agentic Development", "Building and Deploying Web Application with Next.js and Vercel using Kiro", "As software development evolves, workflows are shifting toward agentic development.", "2026-04-25", "12:00 PM", "3:30 PM", "University Auditorium", EventStatus.COMPLETED, 300, 4, 4, "/event-banner.svg", false),
            new Event("kiro-ai", "css", "Creative Student Society", "CSS", "https://api.dicebear.com/9.x/shapes/svg?seed=CSS", "Kiro Nexus: AI Generation", "Kiro Demonstration", "A focused demonstration of AI-assisted workflows for student builders.", "2026-05-01", "10:30 AM", "11:30 AM", "University Auditorium", EventStatus.UPCOMING, 50, 1, 1, "/event-banner.svg", false)
    );

    private final List<Activity> activities = List.of(
            new Activity("a1", "User logged in user", "Just now"),
            new Activity("a2", "User logged in user", "2m ago"),
            new Activity("a3", "User logged in user", "22h ago"),
            new Activity("a4", "Changed Carlos Mendoza's status from active to terminated in QCU - League of Excellent Student...", "17d ago")
    );

    private final Set<String> memberOrganizations = Set.of("jpcs", "syvsis", "lesit");

    public List<User> users() {
        return users;
    }

    public User userByRole(UserRole role) {
        return users.stream().filter(user -> user.role() == role).findFirst().orElse(users.getFirst());
    }

    public List<Organization> organizations() {
        return organizations;
    }

    public Organization createOrganization(Organization request) {
        Organization organization = new Organization(
                UUID.randomUUID().toString(),
                request.name(),
                request.abbreviation(),
                request.description(),
                request.logoUrl() == null || request.logoUrl().isBlank() ? "https://api.dicebear.com/9.x/shapes/svg?seed=NewOrg" : request.logoUrl(),
                request.category(),
                request.academicProgram(),
                request.facultyAdviser(),
                request.facultyContact(),
                request.mission(),
                request.vision(),
                0,
                0
        );
        organizations.addFirst(organization);
        return organization;
    }

    public List<Organization> memberOrganizations() {
        return organizations.stream().filter(organization -> memberOrganizations.contains(organization.id())).toList();
    }

    public List<Event> events() {
        return events;
    }

    public List<Event> memberEvents() {
        return events.stream()
                .filter(event -> !event.membersOnly() || memberOrganizations.contains(event.organizationId()))
                .toList();
    }

    public List<Activity> activities() {
        return activities;
    }

    public List<AttendanceRanking> attendanceRankings() {
        List<Organization> sorted = organizations.stream()
                .sorted(Comparator.comparingInt(Organization::activeMembers).reversed())
                .toList();
        List<AttendanceRanking> rankings = new ArrayList<>();
        for (int index = 0; index < sorted.size(); index++) {
            Organization organization = sorted.get(index);
            List<Event> relatedEvents = events.stream()
                    .filter(event -> event.organizationId().equals(organization.id()))
                    .toList();
            int attendees = relatedEvents.stream().mapToInt(Event::attendanceCount).sum();
            int registered = relatedEvents.stream().mapToInt(Event::registeredCount).sum();
            int rate = registered == 0 ? 0 : Math.round((attendees * 100f) / registered);
            int average = relatedEvents.isEmpty() ? 0 : Math.round((float) attendees / relatedEvents.size());
            rankings.add(new AttendanceRanking(organization, index + 1, rate, relatedEvents.size(), attendees, average));
        }
        return rankings;
    }

    public Map<String, Object> dashboard(UserRole role) {
        List<Event> visibleEvents = role == UserRole.ADMIN ? events : memberEvents();
        List<Event> upcoming = visibleEvents.stream().filter(event -> event.status() == EventStatus.UPCOMING).toList();
        return Map.of(
                "summary", Map.of(
                        "organizations", organizations.size(),
                        "totalEvents", events.size(),
                        "activeMembers", role == UserRole.ADMIN ? 50 : 37,
                        "ongoingEvents", 0
                ),
                "topOrganizations", organizations.stream().sorted(Comparator.comparingInt(Organization::activeMembers).reversed()).limit(3).toList(),
                "upcomingEvents", upcoming,
                "activity", activities
        );
    }

    public Map<String, Object> portal() {
        User user = userByRole(UserRole.MEMBER);
        return Map.of(
                "profile", user,
                "organizations", memberOrganizations(),
                "upcomingEvents", memberEvents().stream().filter(event -> event.status() == EventStatus.UPCOMING).toList(),
                "activity", activities,
                "summary", Map.of("organizations", memberOrganizations().size(), "events", 0)
        );
    }
}
