package kr.ac.knue.cms;

import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.context.annotation.Import;

@Import(MyBatisH2TestConfig.class)
public abstract class IntegrationTestBase {
  @DynamicPropertySource
  static void testDatabaseProperties(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", () -> "jdbc:h2:mem:cms_test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH;INIT=CREATE DOMAIN IF NOT EXISTS JSONB AS JSON");
    registry.add("spring.datasource.driver-class-name", () -> "org.h2.Driver");
    registry.add("spring.datasource.username", () -> "sa");
    registry.add("spring.datasource.password", () -> "");
    registry.add("spring.flyway.locations", () -> "classpath:db/migration-h2");
  }

  protected static String sessionCookie(String setCookieHeader) {
    return setCookieHeader == null ? null : setCookieHeader.split(";", 2)[0];
  }
}
