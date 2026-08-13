package kr.ac.knue.cms.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.List;
import java.util.Map;
import kr.ac.knue.cms.auth.CurrentUser;
import kr.ac.knue.cms.common.api.ApiError;
import kr.ac.knue.cms.domain.CommonMapper;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class AuthInterceptor implements HandlerInterceptor {
  private final CommonMapper mapper;
  private final ObjectMapper objectMapper;
  public AuthInterceptor(CommonMapper mapper, ObjectMapper objectMapper) { this.mapper = mapper; this.objectMapper = objectMapper; }
  @Override public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
    String path = request.getRequestURI();
    if ("OPTIONS".equals(request.getMethod()) || path.equals("/api/health") || path.equals("/api/auth/login") || path.startsWith("/v3/api-docs") || path.startsWith("/swagger-ui")) return true;
    String sessionId = cookie(request, "SESSION");
    if (sessionId == null) return reject(response, 401, "인증 세션이 필요합니다.");
    Map<String,Object> session = mapper.findActiveSession(sessionId);
    if (session == null) return reject(response, 401, "인증 세션이 만료되었습니다.");
    String userId = String.valueOf(session.get("userId"));
    List<String> roles = mapper.findActiveRoleCodes(userId);
    CurrentUser currentUser = new CurrentUser(userId, String.valueOf(session.get("username")), roles);
    request.setAttribute("currentUser", currentUser);
    if (!currentUser.hasRole("R09")) return reject(response, 403, "권한이 없습니다.");
    String screenId = secondWaveScreen(path);
    String actionColumn = actionColumn(request.getMethod());
    if (screenId != null && actionColumn != null && mapper.countAllowedFunctionPermission(roles, screenId, actionColumn) == 0) return reject(response, 403, "기능 권한이 없습니다.");
    return true;
  }
  private String secondWaveScreen(String path) {
    if (path.startsWith("/api/position-assignments")) return "SCR-CMN-POSITION-MGMT";
    if (path.startsWith("/api/function-permissions")) return "SCR-CMN-FUNCTION-PERM-MGMT";
    if (path.startsWith("/api/data-scope-permissions")) return "SCR-CMN-DATA-SCOPE-MGMT";
    return null;
  }
  private String actionColumn(String method) {
    if ("GET".equals(method)) return "can_read";
    if ("POST".equals(method)) return "can_create";
    if ("PUT".equals(method) || "PATCH".equals(method)) return "can_update";
    if ("DELETE".equals(method)) return "can_delete";
    return null;
  }
  private String cookie(HttpServletRequest request, String name) {
    if (request.getCookies() != null) {
      for (Cookie c : request.getCookies()) if (name.equals(c.getName())) return c.getValue();
    }
    String header = request.getHeader("Cookie");
    if (header != null) {
      for (String part : header.split(";")) {
        String[] pair = part.trim().split("=", 2);
        if (pair.length == 2 && name.equals(pair[0])) return pair[1];
      }
    }
    return null;
  }
  private boolean reject(HttpServletResponse response, int status, String message) throws Exception {
    response.setStatus(status); response.setContentType(MediaType.APPLICATION_JSON_VALUE); response.setCharacterEncoding("UTF-8");
    response.getWriter().write(objectMapper.writeValueAsString(ApiError.of(message))); return false;
  }
}
