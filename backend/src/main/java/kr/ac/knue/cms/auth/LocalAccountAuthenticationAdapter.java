package kr.ac.knue.cms.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Map;
import kr.ac.knue.cms.common.api.ValidationException;
import kr.ac.knue.cms.domain.CommonMapper;
import org.springframework.stereotype.Component;

@Component
public class LocalAccountAuthenticationAdapter implements AuthenticationPort {
  private final CommonMapper mapper;
  public LocalAccountAuthenticationAdapter(CommonMapper mapper) { this.mapper = mapper; }
  @Override public Map<String,Object> authenticate(String username, String password) {
    if (username == null || username.isBlank() || password == null || password.isBlank()) throw new ValidationException("아이디와 비밀번호를 입력하세요.", Map.of("username","필수입니다.","password","필수입니다."));
    Map<String,Object> user = mapper.findUserByUsername(username);
    if (user == null || !matches(password, String.valueOf(user.get("passwordHash")))) throw new ValidationException("아이디 또는 비밀번호 확인 필요", Map.of("password","아이디 또는 비밀번호가 올바르지 않습니다."));
    if (!"Y".equals(String.valueOf(user.get("systemUseYn")).trim()) || !"ACTIVE".equals(String.valueOf(user.get("status")).trim())) throw new ValidationException("사용할 수 없는 계정입니다.", Map.of("username","시스템 사용여부 또는 계정 상태를 확인하세요."));
    return user;
  }
  private boolean matches(String raw, String stored) {
    try {
      MessageDigest md = MessageDigest.getInstance("SHA-256");
      String hash = "sha256:" + HexFormat.of().formatHex(md.digest(raw.getBytes(StandardCharsets.UTF_8)));
      return MessageDigest.isEqual(hash.getBytes(StandardCharsets.UTF_8), stored.getBytes(StandardCharsets.UTF_8));
    } catch (Exception e) { return false; }
  }
}
