package kr.ac.knue.cms;

import static org.hamcrest.Matchers.*;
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
class CommonConfigurationContractTest extends IntegrationTestBase {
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
  void common_configuration_values_are_saved_and_reloaded_by_config_key() throws Exception {
    mockMvc.perform(get("/api/common-configurations?page=0&size=10").header("Cookie", cookie))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.success").value(true))
      .andExpect(jsonPath("$.meta.pagination.page").value(0))
      .andExpect(jsonPath("$.meta.pagination.size").value(10))
      .andExpect(jsonPath("$.data[*].configName", hasItems("세션 유휴시간", "페이지당 조회건수", "기본 검색기간", "대량조회 기준건수", "장시간작업 안내 기준")));

    mockMvc.perform(patch("/api/common-configurations/{configKey}", "페이지당 조회건수")
        .header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"configValue\":\"25\"}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.configKey").value("페이지당 조회건수"))
      .andExpect(jsonPath("$.data.configValue").value("25"));

    mockMvc.perform(get("/api/common-configurations/{configKey}", "페이지당 조회건수").header("Cookie", cookie))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.configValue").value("25"));
  }

  @Test
  void common_configuration_update_rejects_blank_or_unknown_key_without_creating_rows() throws Exception {
    mockMvc.perform(patch("/api/common-configurations/{configKey}", "세션 유휴시간")
        .header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"configValue\":\"\"}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.fields.configValue").exists());

    mockMvc.perform(patch("/api/common-configurations/{configKey}", "존재하지 않는 설정")
        .header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"configValue\":\"10\"}"))
      .andExpect(status().isNotFound());

    mockMvc.perform(get("/api/common-configurations?configKey=존재하지 않는 설정").header("Cookie", cookie))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data", hasSize(0)));
  }

  @Test
  void common_configuration_updates_preserve_non_target_values_and_feed_query_defaults() throws Exception {
    mockMvc.perform(patch("/api/common-configurations/{configKey}", "페이지당 조회건수")
        .header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"configValue\":\"30\"}"))
      .andExpect(status().isOk());
    mockMvc.perform(patch("/api/common-configurations/{configKey}", "기본 검색기간")
        .header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"configValue\":\"90\"}"))
      .andExpect(status().isOk());
    mockMvc.perform(patch("/api/common-configurations/{configKey}", "세션 유휴시간")
        .header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"configValue\":\"45\"}"))
      .andExpect(status().isOk());

    mockMvc.perform(get("/api/common-configurations/{configKey}", "페이지당 조회건수").header("Cookie", cookie))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.configValue").value("30"));
    mockMvc.perform(get("/api/common-configurations/{configKey}", "기본 검색기간").header("Cookie", cookie))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.configValue").value("90"));
    mockMvc.perform(get("/api/query-defaults").header("Cookie", cookie))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.pageSize").value("30"))
      .andExpect(jsonPath("$.data.defaultSearchPeriod").value("90"));
  }
}
