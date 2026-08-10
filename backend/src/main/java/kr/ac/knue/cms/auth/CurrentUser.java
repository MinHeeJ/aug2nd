package kr.ac.knue.cms.auth;

import java.util.List;

public record CurrentUser(String userId, String username, List<String> roleCodes) {
  public boolean hasRole(String roleCode) { return roleCodes != null && roleCodes.contains(roleCode); }
}
