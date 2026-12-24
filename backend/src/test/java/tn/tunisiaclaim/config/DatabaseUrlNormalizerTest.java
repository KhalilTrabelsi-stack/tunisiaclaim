package tn.tunisiaclaim.config;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class DatabaseUrlNormalizerTest {

    @Test
    void convertsSupabaseUriToJdbcAndExtractsCredentials() {
        var n = DatabaseUrlNormalizer.normalize(
                "postgresql://postgres:p%40ss@db.abc123.supabase.co:5432/postgres?sslmode=require");

        assertEquals("jdbc:postgresql://db.abc123.supabase.co:5432/postgres?sslmode=require", n.jdbcUrl());
        assertEquals("postgres", n.username());
        assertEquals("p@ss", n.password());
    }

    @Test
    void extractsRefFromDashboardUrl() {
        var n = DatabaseUrlNormalizer.normalize("https://supabase.com/dashboard/project/abc123ref");

        assertEquals("jdbc:postgresql://db.abc123ref.supabase.co:5432/postgres", n.jdbcUrl());
    }

    @Test
    void leavesJdbcUrlUnchanged() {
        var n = DatabaseUrlNormalizer.normalize("jdbc:postgresql://localhost:5432/tunisiaclaim");

        assertEquals("jdbc:postgresql://localhost:5432/tunisiaclaim", n.jdbcUrl());
        assertNull(n.username());
        assertNull(n.password());
    }

    @Test
    void stripsSurroundingQuotes() {
        var n = DatabaseUrlNormalizer.normalize("\"postgres://u:p@h:5432/db\"");

        assertEquals("jdbc:postgresql://h:5432/db", n.jdbcUrl());
        assertEquals("u", n.username());
        assertEquals("p", n.password());
    }
}
