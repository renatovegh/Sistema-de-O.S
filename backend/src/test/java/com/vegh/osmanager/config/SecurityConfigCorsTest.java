package com.vegh.osmanager.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.assertj.core.api.Assertions.assertThat;

class SecurityConfigCorsTest {
    @Test
    void allowsLocalAndConfiguredVercelOriginsWithoutCookieCredentials() {
        var source = new SecurityConfig().corsConfigurationSource("https://os.example.com");
        var request = new MockHttpServletRequest("GET", "/api/os");
        var cors = source.getCorsConfiguration(request);

        assertThat(cors).isNotNull();
        assertThat(cors.getAllowedOriginPatterns())
            .contains("http://localhost:5173", "http://localhost:3000", "https://*.vercel.app",
                "https://os.example.com");
        assertThat(cors.checkOrigin("https://preview-123.vercel.app"))
            .isEqualTo("https://preview-123.vercel.app");
        assertThat(cors.getAllowedMethods()).contains("OPTIONS", "PATCH");
        assertThat(cors.getAllowedHeaders())
            .contains("Authorization", "Content-Type", "Accept", "Origin", "X-Requested-With");
        assertThat(cors.getAllowCredentials()).isFalse();
    }
}
