package kr.ac.knue.cms.db;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import kr.ac.knue.cms.IntegrationTestBase;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

@SpringBootTest
class FoundationSchemaTest extends IntegrationTestBase {
  @Autowired JdbcTemplate jdbc;
  @Test void required_tables_and_common_columns_exist() {
    List<String> tables = List.of("user_accounts","user_account_change_history","korus_personnel_snapshots","organizations","organization_relationship_history","organization_user_mappings","roles","user_role_assignments","user_role_assignment_history","menus","menu_permissions","code_groups","detail_codes","sessions","common_configuration");
    for (String table : tables) {
      Integer exists = jdbc.queryForObject("select count(*) from information_schema.tables where lower(table_schema)='public' and lower(table_name)=?", Integer.class, table);
      assertThat(exists).isEqualTo(1);
      Integer createdAt = jdbc.queryForObject("select count(*) from information_schema.columns where lower(table_schema)='public' and lower(table_name)=? and lower(column_name)='created_at'", Integer.class, table);
      assertThat(createdAt).isEqualTo(1);
    }
  }
}
