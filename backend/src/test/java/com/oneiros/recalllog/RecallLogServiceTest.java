package com.oneiros.recalllog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.oneiros.common.dto.PageResponse;
import com.oneiros.common.exception.FieldValidationException;
import com.oneiros.common.exception.RecallLogAlreadyExistsException;
import com.oneiros.common.exception.RecallLogNotFoundException;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

@ExtendWith(MockitoExtension.class)
class RecallLogServiceTest {

    @Mock
    private RecallLogRepository recallLogRepository;

    @InjectMocks
    private RecallLogService recallLogService;

    @Test
    void deveCriarRegistroDeDiaSemLembrancaComDataInformada() {
        UUID userId = UUID.randomUUID();
        UUID logId = UUID.randomUUID();
        LocalDate date = LocalDate.of(2026, 12, 20);
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        when(recallLogRepository.existsByUserIdAndLoggedDate(userId, date)).thenReturn(false);
        when(recallLogRepository.save(any(RecallLog.class))).thenAnswer(invocation -> {
            RecallLog entity = invocation.getArgument(0);
            return RecallLog.builder()
                    .id(logId)
                    .userId(entity.getUserId())
                    .loggedDate(entity.getLoggedDate())
                    .createdAt(now)
                    .build();
        });

        RecallLogResponse response = recallLogService.create(userId, new RecallLogRequest(date));

        ArgumentCaptor<RecallLog> captor = ArgumentCaptor.forClass(RecallLog.class);
        verify(recallLogRepository).save(captor.capture());

        assertThat(captor.getValue().getUserId()).isEqualTo(userId);
        assertThat(captor.getValue().getLoggedDate()).isEqualTo(date);
        assertThat(response.id()).isEqualTo(logId);
        assertThat(response.loggedDate()).isEqualTo(date);
    }

    @Test
    void deveUsarDataAtualUtcQuandoLoggedDateForOmitida() {
        UUID userId = UUID.randomUUID();
        LocalDate todayUtc = LocalDate.now(ZoneOffset.UTC);

        when(recallLogRepository.existsByUserIdAndLoggedDate(userId, todayUtc)).thenReturn(false);
        when(recallLogRepository.save(any(RecallLog.class))).thenAnswer(invocation -> {
            RecallLog entity = invocation.getArgument(0);
            return RecallLog.builder()
                    .id(UUID.randomUUID())
                    .userId(entity.getUserId())
                    .loggedDate(entity.getLoggedDate())
                    .createdAt(OffsetDateTime.now(ZoneOffset.UTC))
                    .build();
        });

        RecallLogResponse response = recallLogService.create(userId, null);

        assertThat(response.loggedDate()).isEqualTo(todayUtc);
    }

    @Test
    void deveRejeitarDuplicidadeParaMesmoUsuarioEMesmaData() {
        UUID userId = UUID.randomUUID();
        LocalDate date = LocalDate.of(2026, 12, 20);

        when(recallLogRepository.existsByUserIdAndLoggedDate(userId, date)).thenReturn(true);

        assertThatThrownBy(() -> recallLogService.create(userId, new RecallLogRequest(date)))
                .isInstanceOf(RecallLogAlreadyExistsException.class)
                .hasMessage("recallLog.error.alreadyExists");

        verify(recallLogRepository, never()).save(any());
    }

    @Test
    void deveListarRegistrosPorIntervaloOrdenadosPorDataDecrescente() {
        UUID userId = UUID.randomUUID();
        LocalDate start = LocalDate.of(2026, 12, 1);
        LocalDate end = LocalDate.of(2026, 12, 31);
        RecallLog log = RecallLog.builder()
                .id(UUID.randomUUID())
                .userId(userId)
                .loggedDate(LocalDate.of(2026, 12, 18))
                .createdAt(OffsetDateTime.now(ZoneOffset.UTC))
                .build();

        RecallLogFilter filter = new RecallLogFilter(start, end);
        Pageable requestPageable = PageRequest.of(0, 31, Sort.by(Sort.Direction.DESC, "loggedDate"));
        Pageable expectedPageable = PageRequest.of(0, 31, Sort.by(Sort.Direction.DESC, "logged_date", "created_at"));

        when(recallLogRepository.searchByUserId(userId, filter, expectedPageable))
                .thenReturn(new PageImpl<>(List.of(log), expectedPageable, 1));

        PageResponse<RecallLogResponse> response = recallLogService.list(userId, filter, requestPageable);

        assertThat(response.content()).hasSize(1);
        assertThat(response.content().getFirst().loggedDate()).isEqualTo(LocalDate.of(2026, 12, 18));
        verify(recallLogRepository).searchByUserId(userId, filter, expectedPageable);
    }

    @Test
    void deveRejeitarIntervaloDeDatasInvalidoNaListagem() {
        UUID userId = UUID.randomUUID();
        RecallLogFilter invalidFilter = new RecallLogFilter(
                LocalDate.of(2026, 12, 25),
                LocalDate.of(2026, 12, 10)
        );

        assertThatThrownBy(() -> recallLogService.list(userId, invalidFilter, PageRequest.of(0, 31)))
                .isInstanceOf(FieldValidationException.class)
                .extracting("field", "message")
                .containsExactly("startDate", "entry.error.invalidDateRange");

        verify(recallLogRepository, never()).searchByUserId(any(), any(), any());
    }

    @Test
    void deveExcluirRegistroDoProprioUsuarioEBloquearAcessoCruzado() {
        UUID ownerId = UUID.randomUUID();
        UUID otherUserId = UUID.randomUUID();
        UUID logId = UUID.randomUUID();

        when(recallLogRepository.deleteByIdAndUserId(logId, ownerId)).thenReturn(1);
        when(recallLogRepository.deleteByIdAndUserId(logId, otherUserId)).thenReturn(0);

        recallLogService.delete(ownerId, logId);
        verify(recallLogRepository).deleteByIdAndUserId(logId, ownerId);

        assertThatThrownBy(() -> recallLogService.delete(otherUserId, logId))
                .isInstanceOf(RecallLogNotFoundException.class)
                .hasMessage("recallLog.error.notFound");
    }
}
