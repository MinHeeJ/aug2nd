CREATE TABLE IF NOT EXISTS position_assignments (
  position_assignment_id bigserial PRIMARY KEY,
  position_code varchar(50) NOT NULL,
  user_id varchar(50) NOT NULL REFERENCES user_accounts(user_id),
  organization_code varchar(30) NOT NULL REFERENCES organizations(organization_code),
  valid_from date NOT NULL,
  valid_to date,
  use_yn char(1) NOT NULL DEFAULT 'Y' CHECK (use_yn IN ('Y','N')),
  changed_by varchar(50) REFERENCES user_accounts(user_id),
  reason text,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CHECK (valid_to IS NULL OR valid_to >= valid_from)
);
CREATE TABLE IF NOT EXISTS function_permissions (
  function_permission_id bigserial PRIMARY KEY,
  role_code varchar(3) NOT NULL REFERENCES roles(role_code),
  screen_id varchar(100) NOT NULL,
  can_read char(1) NOT NULL DEFAULT 'N' CHECK (can_read IN ('Y','N')),
  can_create char(1) NOT NULL DEFAULT 'N' CHECK (can_create IN ('Y','N')),
  can_update char(1) NOT NULL DEFAULT 'N' CHECK (can_update IN ('Y','N')),
  can_delete char(1) NOT NULL DEFAULT 'N' CHECK (can_delete IN ('Y','N')),
  can_confirm char(1) NOT NULL DEFAULT 'N' CHECK (can_confirm IN ('Y','N')),
  can_certify char(1) NOT NULL DEFAULT 'N' CHECK (can_certify IN ('Y','N')),
  can_approve char(1) NOT NULL DEFAULT 'N' CHECK (can_approve IN ('Y','N')),
  can_cancel_approve char(1) NOT NULL DEFAULT 'N' CHECK (can_cancel_approve IN ('Y','N')),
  can_print char(1) NOT NULL DEFAULT 'N' CHECK (can_print IN ('Y','N')),
  can_excel char(1) NOT NULL DEFAULT 'N' CHECK (can_excel IN ('Y','N')),
  can_batch char(1) NOT NULL DEFAULT 'N' CHECK (can_batch IN ('Y','N')),
  use_yn char(1) NOT NULL DEFAULT 'Y' CHECK (use_yn IN ('Y','N')),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  UNIQUE (role_code, screen_id)
);
CREATE TABLE IF NOT EXISTS data_scope_permissions (
  data_scope_permission_id bigserial PRIMARY KEY,
  role_code varchar(3) NOT NULL REFERENCES roles(role_code),
  scope_type varchar(30) NOT NULL CHECK (scope_type IN ('SELF','DEPARTMENT','COLLEGE','BUSINESS','ALL')),
  organization_code varchar(30) REFERENCES organizations(organization_code),
  business_area varchar(50),
  use_yn char(1) NOT NULL DEFAULT 'Y' CHECK (use_yn IN ('Y','N')),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  UNIQUE (role_code)
);
CREATE INDEX IF NOT EXISTS idx_position_assignments_code_date ON position_assignments(position_code, valid_from, valid_to);
CREATE INDEX IF NOT EXISTS idx_position_assignments_user_org ON position_assignments(user_id, organization_code);
CREATE INDEX IF NOT EXISTS idx_function_permissions_role_screen ON function_permissions(role_code, screen_id);
CREATE INDEX IF NOT EXISTS idx_data_scope_permissions_role ON data_scope_permissions(role_code);

INSERT INTO menus (menu_id, parent_menu_id, menu_name, menu_type, screen_id, url, icon, business_category, description, display_order, use_yn)
SELECT 'MENU_POSITIONS','SYS_USER_ORG','보직 관리','SCREEN','SCR-CMN-POSITION-MGMT','/admin/position-assignments/manage','position','SYSTEM','보직코드·대상 사용자·소속조직·유효기간 관리',3,'Y'
WHERE NOT EXISTS (SELECT 1 FROM menus WHERE menu_id='MENU_POSITIONS');
INSERT INTO menus (menu_id, parent_menu_id, menu_name, menu_type, screen_id, url, icon, business_category, description, display_order, use_yn)
SELECT 'MENU_FUNCTION_PERMISSIONS','SYS_ROLE_PERMISSION','기능 권한 관리','SCREEN','SCR-CMN-FUNCTION-PERM-MGMT','/admin/function-permissions/matrix','function-permission','SYSTEM','역할별 화면 기능 권한 관리',4,'Y'
WHERE NOT EXISTS (SELECT 1 FROM menus WHERE menu_id='MENU_FUNCTION_PERMISSIONS');
INSERT INTO menus (menu_id, parent_menu_id, menu_name, menu_type, screen_id, url, icon, business_category, description, display_order, use_yn)
SELECT 'MENU_DATA_SCOPE','SYS_ROLE_PERMISSION','데이터 범위 권한','SCREEN','SCR-CMN-DATA-SCOPE-MGMT','/admin/data-scope-permissions/manage','data-scope','SYSTEM','역할별 데이터 범위 유형과 조건 관리',5,'Y'
WHERE NOT EXISTS (SELECT 1 FROM menus WHERE menu_id='MENU_DATA_SCOPE');
INSERT INTO menu_permissions (target_type, target_id, menu_id, access_allowed, use_yn)
SELECT 'ROLE','R09','MENU_POSITIONS','Y','Y'
WHERE NOT EXISTS (SELECT 1 FROM menu_permissions WHERE target_type='ROLE' AND target_id='R09' AND menu_id='MENU_POSITIONS');
INSERT INTO menu_permissions (target_type, target_id, menu_id, access_allowed, use_yn)
SELECT 'ROLE','R09','MENU_FUNCTION_PERMISSIONS','Y','Y'
WHERE NOT EXISTS (SELECT 1 FROM menu_permissions WHERE target_type='ROLE' AND target_id='R09' AND menu_id='MENU_FUNCTION_PERMISSIONS');
INSERT INTO menu_permissions (target_type, target_id, menu_id, access_allowed, use_yn)
SELECT 'ROLE','R09','MENU_DATA_SCOPE','Y','Y'
WHERE NOT EXISTS (SELECT 1 FROM menu_permissions WHERE target_type='ROLE' AND target_id='R09' AND menu_id='MENU_DATA_SCOPE');
INSERT INTO function_permissions (role_code, screen_id, can_read, can_create, can_update, can_delete, can_confirm, can_certify, can_approve, can_cancel_approve, can_print, can_excel, can_batch, use_yn)
SELECT 'R09', screen_id, 'Y','Y','Y','Y','Y','Y','Y','Y','Y','Y','Y','Y' FROM menus
WHERE screen_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM function_permissions WHERE role_code='R09' AND screen_id=menus.screen_id);
INSERT INTO data_scope_permissions (role_code, scope_type, organization_code, business_area, use_yn)
SELECT 'R09','ALL',NULL,NULL,'Y'
WHERE NOT EXISTS (SELECT 1 FROM data_scope_permissions WHERE role_code='R09');
INSERT INTO position_assignments (position_code, user_id, organization_code, valid_from, valid_to, use_yn, changed_by, reason)
SELECT 'DEPT_HEAD','user-p2001','CSE',CAST('2026-01-01' AS date),CAST('2026-12-31' AS date),'Y','admin','2차 보직 관리 예시 시드'
WHERE NOT EXISTS (SELECT 1 FROM position_assignments WHERE position_code='DEPT_HEAD' AND user_id='user-p2001' AND organization_code='CSE');
