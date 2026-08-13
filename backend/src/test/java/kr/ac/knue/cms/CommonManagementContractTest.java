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
class CommonManagementContractTest extends IntegrationTestBase {
  @Autowired MockMvc mockMvc;
  String cookie;
  @BeforeEach void login() throws Exception { cookie = sessionCookie(mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("{\"username\":\"admin\",\"password\":\"admin\"}")).andReturn().getResponse().getHeader("Set-Cookie")); }

  @Test void user_search_and_system_access_update_keep_korus_fields_readonly() throws Exception {
    mockMvc.perform(get("/api/users?employeeNo=P2001").header("Cookie", cookie)).andExpect(status().isOk()).andExpect(jsonPath("$.data[0].positionName").exists()).andExpect(jsonPath("$.data[0].lastSyncedAt").exists());
    mockMvc.perform(patch("/api/users/user-p2001/system-access").header("Cookie", cookie).contentType(MediaType.APPLICATION_JSON).content("{\"systemUseYn\":\"N\",\"name\":\"수정금지\"}"))
      .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.korusSource").exists());
    mockMvc.perform(patch("/api/users/user-p2001/system-access").header("Cookie", cookie).contentType(MediaType.APPLICATION_JSON).content("{\"systemUseYn\":\"Y\",\"reason\":\"contract test\"}"))
      .andExpect(status().isOk()).andExpect(jsonPath("$.data.systemUseYn").value("Y"));
  }

  @Test void organization_role_permission_menu_and_code_contracts_are_exercised() throws Exception {
    mockMvc.perform(get("/api/organizations").header("Cookie", cookie)).andExpect(status().isOk()).andExpect(jsonPath("$.data[0].organizationCode").exists());
    mockMvc.perform(put("/api/organizations/CSE/relationships").header("Cookie", cookie).contentType(MediaType.APPLICATION_JSON).content("{\"parentOrganizationCode\":\"EDU\",\"effectiveStartDate\":\"2026-01-02\",\"effectiveEndDate\":\"2026-01-01\"}"))
      .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.effectiveEndDate").exists());
    mockMvc.perform(get("/api/roles").header("Cookie", cookie)).andExpect(status().isOk()).andExpect(jsonPath("$.data[?(@.roleCode=='R09')]").exists());
    mockMvc.perform(put("/api/roles/R09").header("Cookie", cookie).contentType(MediaType.APPLICATION_JSON).content("{\"roleCode\":\"R01\"}"))
      .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.roleCode").exists());
    mockMvc.perform(get("/api/menus/tree").header("Cookie", cookie)).andExpect(status().isOk()).andExpect(jsonPath("$.data[0].menuId").exists());
    mockMvc.perform(put("/api/menus/MENU_USERS/structure").header("Cookie", cookie).contentType(MediaType.APPLICATION_JSON).content("{\"parentMenuId\":\"MENU_USERS\",\"displayOrder\":1}"))
      .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.parentMenuId").exists());
    mockMvc.perform(get("/api/menu-permissions?targetType=ROLE&targetId=R09").header("Cookie", cookie)).andExpect(status().isOk()).andExpect(jsonPath("$.data[0].accessAllowed").exists());
    mockMvc.perform(get("/api/code-groups").header("Cookie", cookie)).andExpect(status().isOk()).andExpect(jsonPath("$.data[0].groupId").exists());
    mockMvc.perform(get("/api/code-groups/EMPLOYMENT_STATUS/codes").header("Cookie", cookie)).andExpect(status().isOk()).andExpect(jsonPath("$.data[0].codeValue").exists());
  }

  @Test void common_environment_settings_are_listed_updated_and_validated() throws Exception {
    mockMvc.perform(get("/api/common-settings").header("Cookie", cookie))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data[?(@.settingKey=='SESSION_IDLE_MINUTES')].settingName").exists())
      .andExpect(jsonPath("$.data[?(@.settingKey=='PAGE_SIZE')].unit").exists());

    mockMvc.perform(put("/api/common-settings/PAGE_SIZE").header("Cookie", cookie).contentType(MediaType.APPLICATION_JSON).content("{\"settingValue\":\"25\",\"userId\":\"user-p2001\"}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.fields.userId").exists());

    mockMvc.perform(put("/api/common-settings/PAGE_SIZE").header("Cookie", cookie).contentType(MediaType.APPLICATION_JSON).content("{\"settingValue\":\"999\"}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.fields.settingValue").exists());

    mockMvc.perform(put("/api/common-settings/PAGE_SIZE").header("Cookie", cookie).contentType(MediaType.APPLICATION_JSON).content("{\"settingValue\":\"50\"}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.settingKey").value("PAGE_SIZE"))
      .andExpect(jsonPath("$.data.settingValue").value("50"));

    mockMvc.perform(get("/api/common-settings").header("Cookie", cookie))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data[?(@.settingKey=='PAGE_SIZE' && @.settingValue=='50')]").exists());
  }
}
