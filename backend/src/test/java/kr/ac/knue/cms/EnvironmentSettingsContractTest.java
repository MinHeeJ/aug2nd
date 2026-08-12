package kr.ac.knue.cms;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class EnvironmentSettingsContractTest extends IntegrationTestBase {
  @Autowired MockMvc mockMvc;
  String cookie;

  @BeforeEach
  void login() throws Exception {
    cookie = sessionCookie(mockMvc.perform(post("/api/auth/login")
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"username\":\"admin\",\"password\":\"admin\"}"))
      .andReturn().getResponse().getHeader("Set-Cookie"));
  }

  @Test
  void environment_settings_are_saved_and_read_back() throws Exception {
    mockMvc.perform(get("/api/common/environment-settings").header("Cookie", cookie))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.sessionIdleMinutes").exists())
      .andExpect(jsonPath("$.data.pageSize").exists())
      .andExpect(jsonPath("$.data.defaultSearchPeriodDays").exists())
      .andExpect(jsonPath("$.data.bulkQueryThresholdCount").exists())
      .andExpect(jsonPath("$.data.longTaskNoticeThresholdMinutes").exists());

    mockMvc.perform(put("/api/common/environment-settings").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"pageSize\":35,\"defaultSearchPeriodDays\":45,\"bulkQueryThresholdCount\":900}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.pageSize").value(35))
      .andExpect(jsonPath("$.data.defaultSearchPeriodDays").value(45))
      .andExpect(jsonPath("$.data.bulkQueryThresholdCount").value(900));

    mockMvc.perform(get("/api/common/environment-settings").header("Cookie", cookie))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.pageSize").value(35))
      .andExpect(jsonPath("$.data.defaultSearchPeriodDays").value(45))
      .andExpect(jsonPath("$.data.bulkQueryThresholdCount").value(900));
  }

  @Test
  void partial_session_and_long_task_update_preserves_other_settings() throws Exception {
    mockMvc.perform(put("/api/common/environment-settings").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"sessionIdleMinutes\":50,\"pageSize\":25,\"defaultSearchPeriodDays\":30,\"bulkQueryThresholdCount\":700,\"longTaskNoticeThresholdMinutes\":8}"))
      .andExpect(status().isOk());

    mockMvc.perform(put("/api/common/environment-settings").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"sessionIdleMinutes\":75,\"longTaskNoticeThresholdMinutes\":12}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.sessionIdleMinutes").value(75))
      .andExpect(jsonPath("$.data.longTaskNoticeThresholdMinutes").value(12))
      .andExpect(jsonPath("$.data.pageSize").value(25))
      .andExpect(jsonPath("$.data.defaultSearchPeriodDays").value(30))
      .andExpect(jsonPath("$.data.bulkQueryThresholdCount").value(700));
  }

  @Test
  void user_query_defaults_expose_saved_page_size_and_search_period() throws Exception {
    mockMvc.perform(put("/api/common/environment-settings").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"pageSize\":60,\"defaultSearchPeriodDays\":90}"))
      .andExpect(status().isOk());

    mockMvc.perform(get("/api/common/environment-settings/query-defaults").header("Cookie", cookie))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.pageSize").value(60))
      .andExpect(jsonPath("$.data.defaultSearchPeriodDays").value(90));
  }

  @Test
  void invalid_numeric_environment_setting_returns_field_errors_without_sensitive_details() throws Exception {
    mockMvc.perform(put("/api/common/environment-settings").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"pageSize\":0}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.success").value(false))
      .andExpect(jsonPath("$.fields.pageSize").exists())
      .andExpect(jsonPath("$.message").value("환경설정 값을 확인하세요."));
  }
}
