package com.soms.backend.admin;

import com.soms.backend.domain.Records.Organization;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.UUID;

@Service
public class AdminOrganizationService {
    private final JdbcTemplate jdbcTemplate;

    public AdminOrganizationService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Organization> findAll() {
        return jdbcTemplate.query(
                """
                SELECT id, name, abbreviation, description, logo_url, category, academic_program,
                       faculty_adviser, faculty_contact_info, mission, vision, total_members, active_members
                FROM organizations
                WHERE is_active = true
                ORDER BY created_at DESC, name ASC
                """,
                (rs, rowNum) -> mapOrganization(rs)
        );
    }

    public Organization findById(String id) {
        try {
            return jdbcTemplate.queryForObject(
                    """
                    SELECT id, name, abbreviation, description, logo_url, category, academic_program,
                           faculty_adviser, faculty_contact_info, mission, vision, total_members, active_members
                    FROM organizations
                    WHERE id = ? AND is_active = true
                    """,
                    (rs, rowNum) -> mapOrganization(rs),
                    UUID.fromString(id)
            );
        } catch (EmptyResultDataAccessException exception) {
            throw new IllegalArgumentException("Organization not found");
        }
    }

    public Organization create(Organization request) {
        return create(request, null);
    }

    public Organization create(Organization request, String logoUrl) {
        return jdbcTemplate.queryForObject(
                """
                INSERT INTO organizations (
                    name, abbreviation, description, logo_url, category, academic_program,
                    faculty_adviser, faculty_contact_info, mission, vision, total_members, active_members
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)
                RETURNING id, name, abbreviation, description, logo_url, category, academic_program,
                          faculty_adviser, faculty_contact_info, mission, vision, total_members, active_members
                """,
                (rs, rowNum) -> mapOrganization(rs),
                request.name(),
                request.abbreviation(),
                request.description(),
                logoOrDefault(request, logoUrl),
                request.category(),
                request.academicProgram(),
                request.facultyAdviser(),
                request.facultyContact(),
                request.mission(),
                request.vision()
        );
    }

    public Organization update(String id, Organization request) {
        return update(id, request, null);
    }

    public Organization update(String id, Organization request, String logoUrl) {
        try {
            Organization current = findById(id);
            return jdbcTemplate.queryForObject(
                    """
                    UPDATE organizations
                    SET name = ?,
                        abbreviation = ?,
                        description = ?,
                        logo_url = ?,
                        category = ?,
                        academic_program = ?,
                        faculty_adviser = ?,
                        faculty_contact_info = ?,
                        mission = ?,
                        vision = ?,
                        updated_at = NOW()
                    WHERE id = ? AND is_active = true
                    RETURNING id, name, abbreviation, description, logo_url, category, academic_program,
                              faculty_adviser, faculty_contact_info, mission, vision, total_members, active_members
                    """,
                    (rs, rowNum) -> mapOrganization(rs),
                    request.name(),
                    request.abbreviation(),
                    request.description(),
                    logoOrExistingOrDefault(request, logoUrl, current.logoUrl()),
                    request.category(),
                    request.academicProgram(),
                    request.facultyAdviser(),
                    request.facultyContact(),
                    request.mission(),
                    request.vision(),
                    UUID.fromString(id)
            );
        } catch (EmptyResultDataAccessException exception) {
            throw new IllegalArgumentException("Organization not found");
        }
    }

    public boolean delete(String id) {
        int deleted = jdbcTemplate.update(
                "DELETE FROM organizations WHERE id = ?",
                UUID.fromString(id)
        );
        return deleted > 0;
    }

    private Organization mapOrganization(ResultSet rs) throws SQLException {
        return new Organization(
                rs.getString("id"),
                rs.getString("name"),
                rs.getString("abbreviation"),
                rs.getString("description"),
                rs.getString("logo_url"),
                rs.getString("category"),
                rs.getString("academic_program"),
                rs.getString("faculty_adviser"),
                rs.getString("faculty_contact_info"),
                rs.getString("mission"),
                rs.getString("vision"),
                rs.getInt("total_members"),
                rs.getInt("active_members")
        );
    }

    private String defaultLogo(Organization request) {
        String seed = request.abbreviation() == null || request.abbreviation().isBlank() ? request.name() : request.abbreviation();
        return "https://api.dicebear.com/9.x/shapes/svg?seed=" + seed.replace(" ", "");
    }

    private String logoOrDefault(Organization request, String logoUrl) {
        if (logoUrl != null && !logoUrl.isBlank()) {
            return logoUrl;
        }
        if (request.logoUrl() != null && !request.logoUrl().isBlank()) {
            return request.logoUrl();
        }
        return defaultLogo(request);
    }

    private String logoOrExistingOrDefault(Organization request, String logoUrl, String existingLogoUrl) {
        if (logoUrl != null && !logoUrl.isBlank()) {
            return logoUrl;
        }
        if (request.logoUrl() != null && !request.logoUrl().isBlank()) {
            return request.logoUrl();
        }
        if (existingLogoUrl != null && !existingLogoUrl.isBlank()) {
            return existingLogoUrl;
        }
        return defaultLogo(request);
    }
}
