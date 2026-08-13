package kr.ac.knue.cms.db;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.util.List;
import kr.ac.knue.cms.IntegrationTestBase;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;

@SpringBootTest
class FoundationSchemaTest extends IntegrationTestBase {
  @Autowired JdbcTemplate jdbc;
  @Test void required_tables_and_common_columns_exist() {
    List<String> tables = List.of("user_accounts","user_account_change_history","korus_personnel_snapshots","organizations","organization_relationship_history","organization_user_mappings","roles","user_role_assignments","user_role_assignment_history","menus","menu_permissions","code_groups","detail_codes","sessions","position_assignments","function_permissions","data_scope_permissions");
    for (String table : tables) {
      Integer exists = jdbc.queryForObject("select count(*) from information_schema.tables where lower(table_schema)='public' and lower(table_name)=?", Integer.class, table);
      assertThat(exists).isEqualTo(1);
      Integer createdAt = jdbc.queryForObject("select count(*) from information_schema.columns where lower(table_schema)='public' and lower(table_name)=? and lower(column_name)='created_at'", Integer.class, table);
      assertThat(createdAt).isEqualTo(1);
    }
  }

  @Test void h2_migration_uses_parser_friendly_seed_statements() throws Exception {
    ClassPathResource migration = new ClassPathResource("db/migration-h2/V004__aug2nd_position_function_data_scope.sql");
    String sql = migration.getContentAsString(StandardCharsets.UTF_8);

    assertThat(sql).doesNotContain("MERGE INTO");
  }
}
