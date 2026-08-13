package kr.ac.knue.cms;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
class ApiContractTest extends IntegrationTestBase {
  @Autowired MockMvc mockMvc;

  @Test void openapi_fixture_is_available_on_classpath() throws Exception {
    assertThat(new ClassPathResource("contracts/openapi.yaml").exists()).isTrue();
  }

  @Test void health_returns_success_envelope() throws Exception {
    mockMvc.perform(get("/api/health")).andExpect(status().isOk()).andExpect(jsonPath("$.success").value(true)).andExpect(jsonPath("$.data.status").value("UP"));
  }

  @Test void protected_api_requires_session_and_login_exposes_admin_navigation() throws Exception {
    mockMvc.perform(get("/api/users")).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.success").value(false));
    MvcResult login = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("{\"username\":\"admin\",\"password\":\"admin\"}"))
      .andExpect(status().isOk()).andExpect(jsonPath("$.data.username").value("admin")).andReturn();
    String cookie = sessionCookie(login.getResponse().getHeader("Set-Cookie"));
    mockMvc.perform(get("/api/auth/me").header("Cookie", cookie)).andExpect(status().isOk()).andExpect(jsonPath("$.data.roleCodes[0]").value("R09"));
    mockMvc.perform(get("/api/navigation/menus").header("Cookie", cookie)).andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(16)).andExpect(jsonPath("$.data[?(@.menuId=='MENU_COMMON_SETTINGS')].url").exists());
  }
}
