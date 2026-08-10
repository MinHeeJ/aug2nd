package kr.ac.knue.cms;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
class MissingApiOperationContractTest extends IntegrationTestBase {
  @Autowired MockMvc mvc;
  @Autowired JdbcTemplate jdbcTemplate;
  String cookie;

  @BeforeEach
  void loginAndResetContractFixtures() throws Exception {
    jdbcTemplate.update("DELETE FROM user_role_assignment_history WHERE assignment_id IN (900001, 900002) OR (user_id = 'user-p2001' AND role_code = 'R08')");
    jdbcTemplate.update("DELETE FROM user_role_assignments WHERE assignment_id IN (900001, 900002) OR (user_id = 'user-p2001' AND role_code = 'R08')");
    jdbcTemplate.update("UPDATE user_accounts SET system_use_yn = 'Y', status = 'ACTIVE' WHERE user_id = 'user-p2001'");
    jdbcTemplate.update("DELETE FROM menu_permissions WHERE menu_id IN ('CONTRACT_MENU', 'CONTRACT_MENU_CHILD')");
    jdbcTemplate.update("DELETE FROM menus WHERE menu_id IN ('CONTRACT_MENU_CHILD', 'CONTRACT_MENU')");
    jdbcTemplate.update("DELETE FROM detail_codes WHERE group_id = 'CONTRACT_GROUP'");
    jdbcTemplate.update("DELETE FROM code_groups WHERE group_id = 'CONTRACT_GROUP'");
    MvcResult login = mvc.perform(post("/api/auth/login")
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"username\":\"admin\",\"password\":\"admin\"}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.success").value(true))
      .andExpect(jsonPath("$.data.userId").value("admin"))
      .andExpect(jsonPath("$.data.roleCodes[0]").value("R09"))
      .andReturn();
    cookie = sessionCookie(login.getResponse().getHeader("Set-Cookie"));
  }

  @Test
  void auth_login_logout_create_and_revoke_session_rows() throws Exception {
    Integer beforeLogin = jdbcTemplate.queryForObject(
      "SELECT count(*) FROM sessions WHERE user_id = 'admin' AND status = 'ACTIVE'", Integer.class);
    MvcResult login = mvc.perform(post("/api/auth/login")
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"username\":\"admin\",\"password\":\"admin\"}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.success").value(true))
      .andExpect(jsonPath("$.data.username").value("admin"))
      .andExpect(header().string("Set-Cookie", org.hamcrest.Matchers.containsString("SESSION=")))
      .andReturn();
    Integer afterLogin = jdbcTemplate.queryForObject(
      "SELECT count(*) FROM sessions WHERE user_id = 'admin' AND status = 'ACTIVE'", Integer.class);
    assertThat(afterLogin).isEqualTo(beforeLogin + 1);

    mvc.perform(post("/api/auth/login")
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"username\":\"\",\"password\":\"\"}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.success").value(false))
      .andExpect(jsonPath("$.fields.username").exists())
      .andExpect(jsonPath("$.fields.password").exists());

    String logoutCookie = sessionCookie(login.getResponse().getHeader("Set-Cookie"));
    mvc.perform(post("/api/auth/logout").header("Cookie", logoutCookie))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.success").value(true))
      .andExpect(jsonPath("$.data.loggedOut").value(true));
    String sessionId = logoutCookie.substring("SESSION=".length());
    String status = jdbcTemplate.queryForObject(
      "SELECT status FROM sessions WHERE session_id = ?", String.class, sessionId);
    assertThat(status).isEqualTo("REVOKED");
  }

  @Test
  void read_operations_return_body_contract_and_enforce_auth() throws Exception {
    mvc.perform(get("/api/menus"))
      .andExpect(status().isUnauthorized())
      .andExpect(jsonPath("$.success").value(false));
    mvc.perform(get("/api/menus").header("Cookie", cookie))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.success").value(true))
      .andExpect(jsonPath("$.data[0].menuId").exists())
      .andExpect(jsonPath("$.data[0].displayOrder").exists());
    mvc.perform(get("/api/menus/my").header("Cookie", cookie))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data[0].menuId").exists());
    mvc.perform(get("/api/organizations/hierarchy").header("Cookie", cookie))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data[0].organizationCode").exists())
      .andExpect(jsonPath("$.data[1].parentOrganizationCode").exists());
    mvc.perform(get("/api/organizations/tree").header("Cookie", cookie))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data[0].organizationCode").exists());
    mvc.perform(get("/api/user-roles").header("Cookie", cookie))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data[0].assignmentId").exists())
      .andExpect(jsonPath("$.data[0].status").exists());
  }

  @Test
  void code_group_and_detail_code_write_operations_validate_and_persist() throws Exception {
    mvc.perform(post("/api/code-groups").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"groupId\":\"CONTRACT_GROUP\",\"groupName\":\"계약 코드그룹\",\"description\":\"contract\",\"managingDepartment\":\"테스트부서\"}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.groupId").value("CONTRACT_GROUP"));
    assertThat(jdbcTemplate.queryForObject(
      "SELECT count(*) FROM code_groups WHERE group_id = 'CONTRACT_GROUP'", Integer.class)).isEqualTo(1);

    mvc.perform(put("/api/code-groups/CONTRACT_GROUP").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"groupName\":\"계약 코드그룹 수정\",\"description\":\"updated\",\"managingDepartment\":\"품질부서\",\"useYn\":\"Y\"}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.groupName").value("계약 코드그룹 수정"));
    assertThat(jdbcTemplate.queryForObject(
      "SELECT group_name FROM code_groups WHERE group_id = 'CONTRACT_GROUP'", String.class)).isEqualTo("계약 코드그룹 수정");

    mvc.perform(post("/api/code-groups/CONTRACT_GROUP/codes").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"codeValue\":\"A\",\"codeName\":\"코드 A\",\"sortOrder\":1,\"validFrom\":\"2026-01-01\"}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.codeValue").value("A"));
    assertThat(jdbcTemplate.queryForObject(
      "SELECT count(*) FROM detail_codes WHERE group_id = 'CONTRACT_GROUP' AND code_value = 'A'", Integer.class)).isEqualTo(1);

    mvc.perform(put("/api/code-groups/CONTRACT_GROUP/codes/A").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"codeName\":\"코드 A 수정\",\"sortOrder\":2,\"useYn\":\"Y\",\"validFrom\":\"2026-01-01\"}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.codeName").value("코드 A 수정"));
    assertThat(jdbcTemplate.queryForObject(
      "SELECT code_name FROM detail_codes WHERE group_id = 'CONTRACT_GROUP' AND code_value = 'A'", String.class)).isEqualTo("코드 A 수정");

    mvc.perform(put("/api/code-groups/UNKNOWN_GROUP").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"groupName\":\"없음\",\"description\":\"none\",\"managingDepartment\":\"none\",\"useYn\":\"Y\"}"))
      .andExpect(status().isNotFound())
      .andExpect(jsonPath("$.success").value(false));
  }

  @Test
  void menu_write_operations_validate_reorder_structure_and_permissions_side_effects() throws Exception {
    mvc.perform(post("/api/menus").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"menuId\":\"CONTRACT_MENU\",\"parentMenuId\":\"SYS\",\"menuName\":\"계약 메뉴\",\"menuType\":\"SCREEN\",\"screenId\":\"SCR-CONTRACT\",\"url\":\"/admin/contract\",\"icon\":\"test\",\"businessCategory\":\"SYSTEM\",\"description\":\"contract\",\"displayOrder\":77}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.menuId").value("CONTRACT_MENU"));
    assertThat(jdbcTemplate.queryForObject(
      "SELECT count(*) FROM menus WHERE menu_id = 'CONTRACT_MENU'", Integer.class)).isEqualTo(1);

    mvc.perform(put("/api/menus/CONTRACT_MENU").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"parentMenuId\":\"SYS\",\"menuName\":\"계약 메뉴 수정\",\"menuType\":\"SCREEN\",\"screenId\":\"SCR-CONTRACT\",\"url\":\"/admin/contract\",\"icon\":\"test\",\"businessCategory\":\"SYSTEM\",\"description\":\"updated\",\"displayOrder\":78,\"useYn\":\"Y\"}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.menuName").value("계약 메뉴 수정"));
    assertThat(jdbcTemplate.queryForObject(
      "SELECT menu_name FROM menus WHERE menu_id = 'CONTRACT_MENU'", String.class)).isEqualTo("계약 메뉴 수정");

    mvc.perform(patch("/api/menus/reorder").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"items\":[{\"menuId\":\"CONTRACT_MENU\",\"displayOrder\":79}]}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.saved").value(1));
    assertThat(jdbcTemplate.queryForObject(
      "SELECT display_order FROM menus WHERE menu_id = 'CONTRACT_MENU'", Integer.class)).isEqualTo(79);

    mvc.perform(put("/api/menus/reorder").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"items\":[{\"menuId\":\"CONTRACT_MENU\",\"displayOrder\":80}]}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.saved").value(1));
    assertThat(jdbcTemplate.queryForObject(
      "SELECT display_order FROM menus WHERE menu_id = 'CONTRACT_MENU'", Integer.class)).isEqualTo(80);

    mvc.perform(put("/api/menus/CONTRACT_MENU/structure").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"parentMenuId\":\"CONTRACT_MENU\",\"displayOrder\":1}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.fields.parentMenuId").exists());

    mvc.perform(put("/api/menus/CONTRACT_MENU/parent").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"parentMenuId\":\"SYS_MENU\",\"displayOrder\":81}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.parentMenuId").value("SYS_MENU"));
    assertThat(jdbcTemplate.queryForObject(
      "SELECT parent_menu_id FROM menus WHERE menu_id = 'CONTRACT_MENU'", String.class)).isEqualTo("SYS_MENU");

    mvc.perform(put("/api/menu-permissions").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"targetType\":\"ROLE\",\"targetId\":\"R09\",\"permissions\":[{\"menuId\":\"CONTRACT_MENU\",\"accessAllowed\":\"Y\"}]}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.saved").value(1));
    assertThat(jdbcTemplate.queryForObject(
      "SELECT access_allowed FROM menu_permissions WHERE target_type = 'ROLE' AND target_id = 'R09' AND menu_id = 'CONTRACT_MENU'", String.class)).isEqualTo("Y");

    mvc.perform(put("/api/menu-permissions").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"targetType\":\"ROLE\",\"targetId\":\"R09\"}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.fields.permissions").exists());
  }

  @Test
  void role_user_role_user_access_and_organization_state_transitions_are_persisted() throws Exception {
    mvc.perform(put("/api/roles/R08").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"roleName\":\"점수산출 감사자\",\"purpose\":\"계약 검증\",\"assignmentCriteria\":\"감사자 지정 기준\",\"defaultDataScope\":\"조회 전용\",\"useYn\":\"Y\"}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.roleCode").value("R08"));
    assertThat(jdbcTemplate.queryForObject(
      "SELECT purpose FROM roles WHERE role_code = 'R08'", String.class)).isEqualTo("계약 검증");

    mvc.perform(post("/api/user-roles").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"userId\":\"user-p2001\",\"roleCode\":\"R08\",\"validFrom\":\"2026-01-01\",\"validTo\":\"2026-12-31\"}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.userId").value("user-p2001"))
      .andExpect(jsonPath("$.data.roleCode").value("R08"));
    assertThat(jdbcTemplate.queryForObject(
      "SELECT count(*) FROM user_role_assignments WHERE user_id = 'user-p2001' AND role_code = 'R08' AND status = 'ACTIVE'", Integer.class)).isEqualTo(1);
    assertThat(jdbcTemplate.queryForObject(
      "SELECT count(*) FROM user_role_assignment_history WHERE user_id = 'user-p2001' AND role_code = 'R08' AND action_type = 'ASSIGN'", Integer.class)).isEqualTo(1);

    jdbcTemplate.update("INSERT INTO user_role_assignments (assignment_id, user_id, role_code, assignment_source, valid_from, approver_user_id, status) VALUES (900001, 'user-p2001', 'R07', 'MANUAL', CURRENT_DATE, 'admin', 'ACTIVE')");
    mvc.perform(patch("/api/user-roles/900001/revoke").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"reason\":\"contract revoke\"}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.assignmentId").value(900001))
      .andExpect(jsonPath("$.data.status").value("REVOKED"));
    assertThat(jdbcTemplate.queryForObject(
      "SELECT status FROM user_role_assignments WHERE assignment_id = 900001", String.class)).isEqualTo("REVOKED");
    assertThat(jdbcTemplate.queryForObject(
      "SELECT count(*) FROM user_role_assignment_history WHERE assignment_id = 900001 AND action_type = 'REVOKE'", Integer.class)).isEqualTo(1);

    mvc.perform(patch("/api/users/user-p2001/system-access").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"systemUseYn\":\"N\",\"reason\":\"contract inactive\"}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.systemUseYn").value("N"))
      .andExpect(jsonPath("$.data.status").value("INACTIVE"));
    assertThat(jdbcTemplate.queryForObject(
      "SELECT status FROM user_accounts WHERE user_id = 'user-p2001'", String.class)).isEqualTo("INACTIVE");
    assertThat(jdbcTemplate.queryForObject(
      "SELECT count(*) FROM user_account_change_history WHERE user_id = 'user-p2001' AND after_value = 'N'", Integer.class)).isGreaterThanOrEqualTo(1);
    mvc.perform(patch("/api/users/user-p2001/system-access").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"systemUseYn\":\"X\"}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.fields.systemUseYn").exists());
    mvc.perform(patch("/api/users/user-p2001/system-access").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"systemUseYn\":\"Y\",\"reason\":\"contract restore\"}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.status").value("ACTIVE"));

    mvc.perform(put("/api/organizations/CSE/relationships").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"parentOrganizationCode\":\"EDU\",\"effectiveStartDate\":\"2026-01-01\",\"effectiveEndDate\":\"2026-12-31\",\"reason\":\"contract relationship\"}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.saved").value(true));
    assertThat(jdbcTemplate.queryForObject(
      "SELECT count(*) FROM organization_relationship_history WHERE organization_code = 'CSE' AND status = 'ACTIVE'", Integer.class)).isEqualTo(1);
    assertThat(jdbcTemplate.queryForObject(
      "SELECT count(*) FROM organization_relationship_history WHERE organization_code = 'CSE' AND status = 'INACTIVE'", Integer.class)).isGreaterThanOrEqualTo(1);

    mvc.perform(put("/api/organizations/CSE/relations").header("Cookie", cookie)
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\"parentOrganizationCode\":\"EDU\",\"effectiveStartDate\":\"2026-02-01\",\"effectiveEndDate\":\"2026-12-31\",\"reason\":\"contract relations alias\"}"))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.data.organizationCode").value("CSE"));
  }
}
