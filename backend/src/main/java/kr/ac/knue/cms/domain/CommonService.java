package kr.ac.knue.cms.domain;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletResponse;
import java.time.LocalDate;
import java.util.*;
import kr.ac.knue.cms.auth.AuthenticationPort;
import kr.ac.knue.cms.auth.CurrentUser;
import kr.ac.knue.cms.common.api.NotFoundException;
import kr.ac.knue.cms.common.api.ValidationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CommonService {
  private final CommonMapper mapper;
  private final AuthenticationPort authenticationPort;
  public CommonService(CommonMapper mapper, AuthenticationPort authenticationPort) { this.mapper = mapper; this.authenticationPort = authenticationPort; }

  @Transactional public Map<String,Object> login(Map<String,Object> body, HttpServletResponse response) {
    Map<String,Object> user = authenticationPort.authenticate(str(body,"username"), str(body,"password"));
    String sessionId = UUID.randomUUID().toString().replace("-", "");
    mapper.createSession(sessionId, String.valueOf(user.get("userId")));
    Cookie cookie = new Cookie("SESSION", sessionId); cookie.setHttpOnly(true); cookie.setPath("/"); cookie.setMaxAge(8*60*60); response.addCookie(cookie);
    response.addHeader("Set-Cookie", "SESSION=" + sessionId + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800");
    return me(new CurrentUser(String.valueOf(user.get("userId")), String.valueOf(user.get("username")), mapper.findActiveRoleCodes(String.valueOf(user.get("userId")))));
  }
  @Transactional public Map<String,Object> logout(String sessionId, HttpServletResponse response) { if (sessionId != null) mapper.revokeSession(sessionId); Cookie c=new Cookie("SESSION",""); c.setPath("/"); c.setMaxAge(0); response.addCookie(c); return Map.of("loggedOut", true); }
  public Map<String,Object> me(CurrentUser user) { return Map.of("userId", user.userId(), "username", user.username(), "roleCodes", user.roleCodes()); }
  public List<Map<String,Object>> navigation(CurrentUser user) { return mapper.navigationMenus(user.roleCodes()); }

  public List<Map<String,Object>> listUsers(Map<String,Object> q) { return mapper.listUsers(q); }
  @Transactional public Map<String,Object> updateUserSystemAccess(String userId, Map<String,Object> body, CurrentUser actor) {
    if (body.containsKey("name") || body.containsKey("employeeNo") || body.containsKey("organizationCode") || body.containsKey("jobGrade")) throw new ValidationException("KORUS 원천 인사정보는 수정할 수 없습니다.", Map.of("korusSource","조회 전용입니다."));
    String yn = defaultStr(body,"systemUseYn", defaultStr(body,"useYn", null));
    if (!List.of("Y","N").contains(yn)) throw new ValidationException("사용여부를 확인하세요.", Map.of("systemUseYn","Y 또는 N만 허용됩니다."));
    Map<String,Object> before = mapper.findUserById(userId); if (before == null) throw new NotFoundException("사용자를 찾을 수 없습니다.");
    Map<String,Object> req = new HashMap<>(); req.put("userId", userId); req.put("systemUseYn", yn); req.put("status", "Y".equals(yn)?"ACTIVE":"INACTIVE");
    mapper.updateUserSystemAccess(req);
    req.put("changedField", "system_use_yn"); req.put("beforeValue", String.valueOf(before.get("systemUseYn"))); req.put("afterValue", yn); req.put("changedBy", actor.userId()); req.put("reason", body.getOrDefault("reason", "system access update")); mapper.insertUserChange(req);
    return Map.of("userId", userId, "systemUseYn", yn, "status", req.get("status"));
  }
  public List<Map<String,Object>> listOrganizations(Map<String,Object> q) { return mapper.listOrganizations(q); }
  public List<Map<String,Object>> getOrganizationHierarchy() { return mapper.getOrganizationHierarchy(); }
  @Transactional public Map<String,Object> updateOrganizationRelationship(String code, Map<String,Object> body, CurrentUser actor) {
    String start = required(body,"effectiveStartDate"); String end = str(body,"effectiveEndDate");
    if (end != null && !end.isBlank() && LocalDate.parse(end).isBefore(LocalDate.parse(start))) throw new ValidationException("적용 종료일은 시작일보다 이전일 수 없습니다.", Map.of("effectiveEndDate","시작일 이후여야 합니다."));
    Map<String,Object> req = new HashMap<>(body); req.put("organizationCode", code); req.put("changedBy", actor.userId());
    mapper.deactivateOrganizationRelationships(code); mapper.insertOrganizationRelationship(req); return Map.of("organizationCode", code, "saved", true);
  }
  public List<Map<String,Object>> listRoles(Map<String,Object> q) { return mapper.listRoles(q); }
  @Transactional public Map<String,Object> updateRole(String roleCode, Map<String,Object> body) {
    if (body.containsKey("roleCode") && !roleCode.equals(body.get("roleCode"))) throw new ValidationException("역할코드는 변경할 수 없습니다.", Map.of("roleCode","불변 식별자입니다."));
    Map<String,Object> req = new HashMap<>(body); req.put("roleCode", roleCode); req.putIfAbsent("useYn","Y"); if (mapper.updateRole(req)==0) throw new NotFoundException("역할을 찾을 수 없습니다."); return req;
  }
  public List<Map<String,Object>> listUserRoles(Map<String,Object> q) { return mapper.listUserRoles(q); }
  @Transactional public Map<String,Object> assignUserRole(Map<String,Object> body, CurrentUser actor) {
    Map<String,String> f = new LinkedHashMap<>(); for (String k: List.of("userId","roleCode","validFrom")) if (str(body,k)==null || str(body,k).isBlank()) f.put(k,"필수입니다."); if (!f.isEmpty()) throw new ValidationException("필수값을 확인하세요.", f);
    body.putIfAbsent("assignmentSource","MANUAL"); body.putIfAbsent("approverUserId", actor.userId()); mapper.assignUserRole(body); body.put("actionType","ASSIGN"); body.put("processedBy", actor.userId()); mapper.insertUserRoleHistory(body); return body;
  }
  @Transactional public Map<String,Object> revokeUserRole(Long id, Map<String,Object> body, CurrentUser actor) {
    Map<String,Object> existing = mapper.findUserRoleAssignment(id); if (existing == null) throw new NotFoundException("사용자 역할을 찾을 수 없습니다.");
    Map<String,Object> req = new HashMap<>(body); req.put("assignmentId", id); if (mapper.revokeUserRole(req)==0) throw new ValidationException("회수할 수 없는 역할 상태입니다.", Map.of("assignmentId","ACTIVE 상태만 회수할 수 있습니다."));
    req.putAll(existing); req.put("actionType","REVOKE"); req.put("processedBy", actor.userId()); req.putIfAbsent("reason", "role revoke"); mapper.insertUserRoleHistory(req); return Map.of("assignmentId", id, "status", "REVOKED");
  }
  public List<Map<String,Object>> getMenuPermissions(Map<String,Object> q) { return mapper.getMenuPermissions(q); }
  @Transactional public Map<String,Object> saveMenuPermissions(Map<String,Object> body) {
    String targetType=required(body,"targetType"), targetId=required(body,"targetId"); Object raw=body.get("permissions"); if (!(raw instanceof List<?> list)) throw new ValidationException("권한 목록이 필요합니다.", Map.of("permissions","필수입니다."));
    for(Object o:list){ Map<String,Object> item=new HashMap<>((Map<String,Object>)o); item.put("targetType",targetType); item.put("targetId",targetId); item.putIfAbsent("accessAllowed","N"); mapper.upsertMenuPermission(item); }
    return Map.of("saved", list.size());
  }
  public List<Map<String,Object>> getMenuTree() { return mapper.getMenuTree(); }
  @Transactional public Map<String,Object> updateMenuStructure(String menuId, Map<String,Object> body) { if (menuId.equals(str(body,"parentMenuId"))) throw new ValidationException("자기 자신을 부모 메뉴로 지정할 수 없습니다.", Map.of("parentMenuId","자기 자신은 허용되지 않습니다.")); Map<String,Object> req=new HashMap<>(body); req.put("menuId",menuId); req.putIfAbsent("displayOrder",0); mapper.updateMenuStructure(req); return req; }
  @Transactional public Map<String,Object> reorderMenus(Map<String,Object> body) { Object raw=body.get("items"); if (!(raw instanceof List<?> list)) throw new ValidationException("순서 목록이 필요합니다.", Map.of("items","필수입니다.")); for(Object o:list) mapper.reorderMenu((Map<String,Object>)o); return Map.of("saved", list.size()); }
  public List<Map<String,Object>> listMenus(Map<String,Object> q) { return mapper.listMenus(q); }
  @Transactional public Map<String,Object> createMenu(Map<String,Object> body) { body.putIfAbsent("useYn","Y"); body.putIfAbsent("displayOrder",0); mapper.createMenu(body); return body; }
  @Transactional public Map<String,Object> updateMenu(String menuId, Map<String,Object> body) { Map<String,Object> req=new HashMap<>(body); req.put("menuId",menuId); req.putIfAbsent("useYn","Y"); req.putIfAbsent("displayOrder",0); if(mapper.updateMenu(req)==0) throw new NotFoundException("메뉴를 찾을 수 없습니다."); return req; }
  public List<Map<String,Object>> listCodeGroups(Map<String,Object> q) { return mapper.listCodeGroups(q); }
  @Transactional public Map<String,Object> createCodeGroup(Map<String,Object> body) { body.putIfAbsent("useYn","Y"); mapper.createCodeGroup(body); return body; }
  @Transactional public Map<String,Object> updateCodeGroup(String groupId, Map<String,Object> body) { Map<String,Object> req=new HashMap<>(body); req.put("groupId",groupId); req.putIfAbsent("useYn","Y"); if(mapper.updateCodeGroup(req)==0) throw new NotFoundException("코드그룹을 찾을 수 없습니다."); return req; }
  public List<Map<String,Object>> listDetailCodes(String groupId) { return mapper.listDetailCodes(Map.of("groupId", groupId)); }
  @Transactional public Map<String,Object> createDetailCode(String groupId, Map<String,Object> body) { body.put("groupId",groupId); body.putIfAbsent("sortOrder",0); body.putIfAbsent("useYn","Y"); body.putIfAbsent("additionalAttributes","{}"); mapper.createDetailCode(body); return body; }
  @Transactional public Map<String,Object> updateDetailCode(String groupId, String code, Map<String,Object> body) { body.put("groupId",groupId); body.put("codeValue",code); body.putIfAbsent("sortOrder",0); body.putIfAbsent("useYn","Y"); body.putIfAbsent("additionalAttributes","{}"); if(mapper.updateDetailCode(body)==0) throw new NotFoundException("상세코드를 찾을 수 없습니다."); return body; }

  public Map<String,Object> listCommonConfigurations(Map<String,Object> q) {
    int page = parseInt(defaultStr(q, "page", "0"), 0);
    int size = parseInt(defaultStr(q, "size", defaultPageSize()), 20);
    if (page < 0) throw new ValidationException("페이지 번호를 확인하세요.", Map.of("page", "0 이상이어야 합니다."));
    if (size < 1 || size > 500) throw new ValidationException("페이지당 조회건수를 확인하세요.", Map.of("size", "1~500 범위여야 합니다."));
    Map<String,Object> filters = new HashMap<>(q);
    filters.put("page", page);
    filters.put("size", size);
    filters.put("offset", page * size);
    long total = mapper.countCommonConfigurations(filters);
    List<Map<String,Object>> rows = mapper.listCommonConfigurations(filters);
    int totalPages = total == 0 ? 0 : (int) Math.ceil((double) total / size);
    return Map.of(
      "rows", rows,
      "pagination", Map.of("page", page, "size", size, "totalElements", total, "totalPages", totalPages)
    );
  }

  public Map<String,Object> getCommonConfiguration(String configKey) {
    Map<String,Object> row = mapper.findCommonConfiguration(configKey);
    if (row == null) throw new NotFoundException("환경설정을 찾을 수 없습니다.");
    return row;
  }

  @Transactional public Map<String,Object> updateCommonConfiguration(String configKey, Map<String,Object> body) {
    String value = str(body, "configValue");
    if (value == null || value.isBlank()) throw new ValidationException("환경설정 값을 확인하세요.", Map.of("configValue", "필수입니다."));
    if (mapper.findCommonConfiguration(configKey) == null) throw new NotFoundException("환경설정을 찾을 수 없습니다.");
    Map<String,Object> req = new HashMap<>();
    req.put("configKey", configKey);
    req.put("configValue", value);
    mapper.updateCommonConfiguration(req);
    return getCommonConfiguration(configKey);
  }

  public Map<String,Object> queryDefaults() {
    Map<String,Object> pageSize = getCommonConfiguration("페이지당 조회건수");
    Map<String,Object> defaultSearchPeriod = getCommonConfiguration("기본 검색기간");
    return Map.of("pageSize", String.valueOf(pageSize.get("configValue")), "defaultSearchPeriod", String.valueOf(defaultSearchPeriod.get("configValue")));
  }

  public Map<String,Object> pageSizeDefault() { return Map.of("pageSize", String.valueOf(getCommonConfiguration("페이지당 조회건수").get("configValue"))); }
  public Map<String,Object> defaultSearchPeriod() { return Map.of("defaultSearchPeriod", String.valueOf(getCommonConfiguration("기본 검색기간").get("configValue"))); }
  public Map<String,Object> configKeyPayload(String configKey) { getCommonConfiguration(configKey); return Map.of("configKey", configKey); }
  @Transactional public Map<String,Object> configValuePayload(String configKey, Map<String,Object> body) {
    Map<String,Object> updated = updateCommonConfiguration(configKey, body);
    return Map.of("configKey", updated.get("configKey"), "configValue", updated.get("configValue"));
  }

  private String str(Map<String,Object> m, String k) { Object v=m.get(k); return v==null?null:String.valueOf(v); }
  private String defaultStr(Map<String,Object> m, String k, String d) { String v=str(m,k); return v==null?d:v; }
  private String required(Map<String,Object> m, String k) { String v=str(m,k); if(v==null || v.isBlank()) throw new ValidationException("필수값을 확인하세요.", Map.of(k,"필수입니다.")); return v; }
  private int parseInt(String value, int fallback) { try { return Integer.parseInt(value); } catch (Exception ignored) { return fallback; } }
  private String defaultPageSize() {
    Map<String,Object> row = mapper.findCommonConfiguration("페이지당 조회건수");
    return row == null ? "20" : String.valueOf(row.get("configValue"));
  }
}
