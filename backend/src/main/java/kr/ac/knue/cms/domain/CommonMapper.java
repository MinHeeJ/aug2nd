package kr.ac.knue.cms.domain;

import java.util.List;
import java.util.Map;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface CommonMapper {
  Map<String,Object> findUserByUsername(@Param("username") String username);
  Map<String,Object> findUserById(@Param("userId") String userId);
  List<String> findActiveRoleCodes(@Param("userId") String userId);
  void createSession(@Param("sessionId") String sessionId, @Param("userId") String userId);
  void revokeSession(@Param("sessionId") String sessionId);
  Map<String,Object> findActiveSession(@Param("sessionId") String sessionId);
  List<Map<String,Object>> navigationMenus(@Param("roleCodes") List<String> roleCodes);

  List<Map<String,Object>> listUsers(Map<String,Object> filters);
  int updateUserSystemAccess(Map<String,Object> request);
  void insertUserChange(Map<String,Object> request);
  List<Map<String,Object>> listOrganizations(Map<String,Object> filters);
  List<Map<String,Object>> getOrganizationHierarchy();
  void deactivateOrganizationRelationships(@Param("organizationCode") String organizationCode);
  void insertOrganizationRelationship(Map<String,Object> request);

  List<Map<String,Object>> listRoles(Map<String,Object> filters);
  int updateRole(Map<String,Object> request);
  List<Map<String,Object>> listUserRoles(Map<String,Object> filters);
  void assignUserRole(Map<String,Object> request);
  void insertUserRoleHistory(Map<String,Object> request);
  int revokeUserRole(Map<String,Object> request);
  Map<String,Object> findUserRoleAssignment(@Param("assignmentId") Long assignmentId);

  List<Map<String,Object>> getMenuPermissions(Map<String,Object> filters);
  void upsertMenuPermission(Map<String,Object> request);
  List<Map<String,Object>> getMenuTree();
  int updateMenuStructure(Map<String,Object> request);
  int reorderMenu(Map<String,Object> request);
  List<Map<String,Object>> listMenus(Map<String,Object> filters);
  void createMenu(Map<String,Object> request);
  int updateMenu(Map<String,Object> request);

  List<Map<String,Object>> listCodeGroups(Map<String,Object> filters);
  void createCodeGroup(Map<String,Object> request);
  int updateCodeGroup(Map<String,Object> request);
  List<Map<String,Object>> listDetailCodes(Map<String,Object> filters);
  void createDetailCode(Map<String,Object> request);
  int updateDetailCode(Map<String,Object> request);

  List<Map<String,Object>> listPositionAssignments(Map<String,Object> filters);
  void createPositionAssignment(Map<String,Object> request);
  int updatePositionAssignment(Map<String,Object> request);
  List<Map<String,Object>> listFunctionPermissions(Map<String,Object> filters);
  void upsertFunctionPermission(Map<String,Object> request);
  List<Map<String,Object>> listDataScopePermissions(Map<String,Object> filters);
  void upsertDataScopePermission(Map<String,Object> request);
  int countAllowedFunctionPermission(@Param("roleCodes") List<String> roleCodes, @Param("screenId") String screenId, @Param("actionColumn") String actionColumn);
}
