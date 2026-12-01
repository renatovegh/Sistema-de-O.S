package com.vegh.osmanager.service;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GoogleOAuthStateServiceTest {
    @Test
    void stateIsBoundToUserAndCanOnlyBeConsumedOnce() {
        GoogleOAuthStateService stateService = new GoogleOAuthStateService();
        UUID userId = UUID.randomUUID();

        String state = stateService.create(userId);

        assertThat(stateService.consume(state)).isEqualTo(userId);
        assertThatThrownBy(() -> stateService.consume(state))
            .isInstanceOf(ResponseStatusException.class);
    }
}
