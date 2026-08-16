package kr.ac.knue.cms.db;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;

class OracleMigrationContractTest {
  private static final Path PROJECT_ROOT = Path.of(System.getProperty("user.dir"));

  @Test
  void runtime_configuration_uses_oracle_free_23ai_driver_and_flyway_support() throws IOException {
    String pom = readProjectFile("pom.xml");
    String application = readProjectFile("src/main/resources/application.yml");
    String compose = readProjectFileOrClasspathFixture("../infra/docker-compose.yml", "contracts/docker-compose.yml");

    assertThat(pom).contains("com.oracle.database.jdbc", "ojdbc11", "flyway-database-oracle");
    assertThat(pom).doesNotContain("org.postgresql", "flyway-database-postgresql");
    assertThat(application).contains("jdbc:oracle:thin:@//database:1521/FREEPDB1", "oracle.jdbc.OracleDriver");
    assertThat(application).doesNotContain("jdbc:postgresql");
    assertThat(compose).contains("gvenzl/oracle-free", "APP_USER", "APP_USER_PASSWORD", "FREEPDB1");
    assertThat(compose).doesNotContain("postgres:", "POSTGRES_", "pg_isready", "jdbc:postgresql");
  }

  @Test
  void production_migrations_and_mybatis_sql_do_not_use_postgresql_only_syntax() throws IOException {
    List<String> resourceFiles = List.of(
        "src/main/resources/db/migration/V001__foundation_schema.sql",
        "src/main/resources/db/migration/V002__seed_roles_menus_admin.sql",
        "src/main/resources/db/migration/V003__seed_mock_personnel_organization.sql",
        "src/main/resources/schema.sql",
        "src/main/resources/mapper/CommonMapper.xml");

    for (String file : resourceFiles) {
      String content = readProjectFile(file).toLowerCase();
      assertThat(content)
          .as(file)
          .doesNotContain("bigserial", " jsonb", "now()", "on conflict", "excluded.", "ilike", "::date", "string_agg", " limit ", "jdbc:postgresql");
    }
  }

  @Test
  void oracle_mappers_are_selected_by_database_id_for_vendor_specific_dml() throws IOException {
    String config = readProjectFile("src/main/java/kr/ac/knue/cms/config/MyBatisDatabaseIdConfig.java");
    String mapper = readProjectFile("src/main/resources/mapper/CommonMapper.xml");

    assertThat(config).contains("Oracle", "oracle");
    assertThat(mapper).contains("databaseId=\"oracle\"", "MERGE INTO menu_permissions", "CURRENT_TIMESTAMP", "FETCH FIRST 200 ROWS ONLY");
  }

  private static String readProjectFile(String relativePath) throws IOException {
    return Files.readString(PROJECT_ROOT.resolve(relativePath).normalize());
  }

  private static String readProjectFileOrClasspathFixture(String relativePath, String classpathFixture)
      throws IOException {
    ClassPathResource resource = new ClassPathResource(classpathFixture);
    assertThat(resource.exists())
        .as("classpath fixture %s must be packaged for Docker build-stage tests", classpathFixture)
        .isTrue();
    String fixtureContent = resource.getContentAsString(StandardCharsets.UTF_8);

    Path projectFile = PROJECT_ROOT.resolve(relativePath).normalize();
    if (Files.exists(projectFile)) {
      String projectContent = Files.readString(projectFile);
      assertThat(fixtureContent)
          .as("classpath fixture %s must mirror %s", classpathFixture, relativePath)
          .isEqualTo(projectContent);
      return projectContent;
    }

    return fixtureContent;
  }
}
