package kr.ac.knue.cms.domain;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.LinkedHashMap;
import java.util.Map;
import kr.ac.knue.cms.auth.CurrentUser;
import kr.ac.knue.cms.common.api.ApiResponse;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class CommonController {
  private final CommonService service;
  public CommonController(CommonService service) { this.service = service; }
  @GetMapping("/health") ApiResponse health() { return ApiResponse.ok(Map.of("status","UP","service","cms-common-foundation")); }
  @PostMapping("/auth/login") ApiResponse login(@RequestBody Map<String,Object> body, HttpServletResponse response) { return ApiResponse.ok(service.login(body, response)); }
  @PostMapping("/auth/logout") ApiResponse logout(HttpServletRequest request, HttpServletResponse response) { return ApiResponse.ok(service.logout(cookie(request), response)); }
  @GetMapping("/auth/me") ApiResponse me(HttpServletRequest request) { return ApiResponse.ok(service.me(current(request))); }
  @GetMapping("/navigation/menus") ApiResponse navigationMenus(HttpServletRequest request) { return ApiResponse.ok(service.navigation(current(request))); }
  @GetMapping("/menus/my") ApiResponse myMenus(HttpServletRequest request) { return ApiResponse.ok(service.navigation(current(request))); }

  @GetMapping("/users") ApiResponse users(@RequestParam Map<String,Object> q) { return ApiResponse.ok(service.listUsers(q)); }
  @PatchMapping("/users/{userId}/system-access") ApiResponse userAccess(@PathVariable String userId, @RequestBody Map<String,Object> body, HttpServletRequest request) { return ApiResponse.ok(service.updateUserSystemAccess(userId, body, current(request))); }
  @GetMapping("/organizations") ApiResponse organizations(@RequestParam Map<String,Object> q) { return ApiResponse.ok(service.listOrganizations(q)); }
  @GetMapping("/organizations/hierarchy") ApiResponse organizationHierarchy() { return ApiResponse.ok(service.getOrganizationHierarchy()); }
  @GetMapping("/organizations/tree") ApiResponse organizationTree() { return ApiResponse.ok(service.getOrganizationHierarchy()); }
  @PutMapping("/organizations/{organizationCode}/relationships") ApiResponse organizationRelationships(@PathVariable String organizationCode, @RequestBody Map<String,Object> body, HttpServletRequest request) { return ApiResponse.ok(service.updateOrganizationRelationship(organizationCode, body, current(request))); }
  @PutMapping("/organizations/{organizationCode}/relations") ApiResponse organizationRelations(@PathVariable String organizationCode, @RequestBody Map<String,Object> body, HttpServletRequest request) { return ApiResponse.ok(service.updateOrganizationRelationship(organizationCode, body, current(request))); }

  @GetMapping("/roles") ApiResponse roles(@RequestParam Map<String,Object> q) { return ApiResponse.ok(service.listRoles(q)); }
  @PutMapping("/roles/{roleCode}") ApiResponse role(@PathVariable String roleCode, @RequestBody Map<String,Object> body) { return ApiResponse.ok(service.updateRole(roleCode, body)); }
  @GetMapping("/user-roles") ApiResponse userRoles(@RequestParam Map<String,Object> q) { return ApiResponse.ok(service.listUserRoles(q)); }
  @PostMapping("/user-roles") ApiResponse assignRole(@RequestBody Map<String,Object> body, HttpServletRequest request) { return ApiResponse.ok(service.assignUserRole(body, current(request))); }
  @PatchMapping("/user-roles/{assignmentId}/revoke") ApiResponse revokeRole(@PathVariable Long assignmentId, @RequestBody Map<String,Object> body, HttpServletRequest request) { return ApiResponse.ok(service.revokeUserRole(assignmentId, body, current(request))); }

  @GetMapping("/menu-permissions") ApiResponse menuPermissions(@RequestParam Map<String,Object> q) { return ApiResponse.ok(service.getMenuPermissions(q)); }
  @PutMapping("/menu-permissions") ApiResponse saveMenuPermissions(@RequestBody Map<String,Object> body) { return ApiResponse.ok(service.saveMenuPermissions(body)); }
  @GetMapping("/menus/tree") ApiResponse menuTree() { return ApiResponse.ok(service.getMenuTree()); }
  @PutMapping("/menus/{menuId}/structure") ApiResponse menuStructure(@PathVariable String menuId, @RequestBody Map<String,Object> body) { return ApiResponse.ok(service.updateMenuStructure(menuId, body)); }
  @PutMapping("/menus/{menuId}/parent") ApiResponse menuParent(@PathVariable String menuId, @RequestBody Map<String,Object> body) { return ApiResponse.ok(service.updateMenuStructure(menuId, body)); }
  @PatchMapping("/menus/reorder") ApiResponse reorderMenusPatch(@RequestBody Map<String,Object> body) { return ApiResponse.ok(service.reorderMenus(body)); }
  @PutMapping("/menus/reorder") ApiResponse reorderMenusPut(@RequestBody Map<String,Object> body) { return ApiResponse.ok(service.reorderMenus(body)); }
  @GetMapping("/menus") ApiResponse menus(@RequestParam Map<String,Object> q) { return ApiResponse.ok(service.listMenus(q)); }
  @PostMapping("/menus") ApiResponse createMenu(@RequestBody Map<String,Object> body) { return ApiResponse.ok(service.createMenu(body)); }
  @PutMapping("/menus/{menuId}") ApiResponse updateMenu(@PathVariable String menuId, @RequestBody Map<String,Object> body) { return ApiResponse.ok(service.updateMenu(menuId, body)); }

  @GetMapping("/code-groups") ApiResponse codeGroups(@RequestParam Map<String,Object> q) { return ApiResponse.ok(service.listCodeGroups(q)); }
  @PostMapping("/code-groups") ApiResponse createCodeGroup(@RequestBody Map<String,Object> body) { return ApiResponse.ok(service.createCodeGroup(body)); }
  @PutMapping("/code-groups/{groupId}") ApiResponse updateCodeGroup(@PathVariable String groupId, @RequestBody Map<String,Object> body) { return ApiResponse.ok(service.updateCodeGroup(groupId, body)); }
  @GetMapping("/code-groups/{groupId}/codes") ApiResponse detailCodes(@PathVariable String groupId) { return ApiResponse.ok(service.listDetailCodes(groupId)); }
  @PostMapping("/code-groups/{groupId}/codes") ApiResponse createDetailCode(@PathVariable String groupId, @RequestBody Map<String,Object> body) { return ApiResponse.ok(service.createDetailCode(groupId, body)); }
  @PutMapping("/code-groups/{groupId}/codes/{codeValue}") ApiResponse updateDetailCode(@PathVariable String groupId, @PathVariable String codeValue, @RequestBody Map<String,Object> body) { return ApiResponse.ok(service.updateDetailCode(groupId, codeValue, body)); }

  @GetMapping("/position-assignments") ApiResponse positionAssignments(@RequestParam Map<String,Object> q) { return ApiResponse.ok(service.listPositionAssignments(q)); }
  @PostMapping("/position-assignments") ApiResponse createPositionAssignment(@RequestBody Map<String,Object> body, HttpServletRequest request) { return ApiResponse.ok(service.createPositionAssignment(body, current(request))); }
  @PutMapping("/position-assignments/{assignmentId}") ApiResponse updatePositionAssignment(@PathVariable Long assignmentId, @RequestBody Map<String,Object> body, HttpServletRequest request) { return ApiResponse.ok(service.updatePositionAssignment(assignmentId, body, current(request))); }
  @GetMapping("/function-permissions") ApiResponse functionPermissions(@RequestParam Map<String,Object> q) { return ApiResponse.ok(service.listFunctionPermissions(q)); }
  @PutMapping("/function-permissions") ApiResponse saveFunctionPermission(@RequestBody Map<String,Object> body) { return ApiResponse.ok(service.saveFunctionPermission(body)); }
  @GetMapping("/data-scope-permissions") ApiResponse dataScopePermissions(@RequestParam Map<String,Object> q) { return ApiResponse.ok(service.listDataScopePermissions(q)); }
  @PutMapping("/data-scope-permissions") ApiResponse saveDataScopePermission(@RequestBody Map<String,Object> body) { return ApiResponse.ok(service.saveDataScopePermission(body)); }

  private CurrentUser current(HttpServletRequest request) { return (CurrentUser) request.getAttribute("currentUser"); }
  private String cookie(HttpServletRequest request) {
    if (request.getCookies() != null) {
      for (Cookie c: request.getCookies()) if ("SESSION".equals(c.getName())) return c.getValue();
    }
    String header = request.getHeader("Cookie");
    if (header != null) {
      for (String part : header.split(";")) {
        String[] pair = part.trim().split("=", 2);
        if (pair.length == 2 && "SESSION".equals(pair[0])) return pair[1];
      }
    }
    return null;
  }
}
