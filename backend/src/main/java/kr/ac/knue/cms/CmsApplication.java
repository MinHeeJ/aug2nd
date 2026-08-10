package kr.ac.knue.cms;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.mybatis.spring.annotation.MapperScan;

@SpringBootApplication
@MapperScan("kr.ac.knue.cms.domain")
public class CmsApplication {
  public static void main(String[] args) { SpringApplication.run(CmsApplication.class, args); }
}
