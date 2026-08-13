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
COMMENT ON TABLE position_assignments IS '보직 관리 데이터. 보직코드, 대상 사용자, 소속조직, 유효기간을 로컬 DB에서 관리하며 KORUS 인사·조직 원천정보는 변경하지 않는다.';
COMMENT ON COLUMN position_assignments.position_code IS 'DEPT_HEAD:학과장|COLLEGE_ADMIN:단과대학행정|SYSTEM_ADMIN:시스템관리';
COMMENT ON COLUMN position_assignments.user_id IS 'user_accounts.user_id 참조 의도 (보직 대상 사용자)';
COMMENT ON COLUMN position_assignments.organization_code IS 'organizations.organization_code 참조 의도 (보직 소속조직)';
COMMENT ON COLUMN position_assignments.use_yn IS 'Y:사용|N:미사용';
COMMENT ON COLUMN position_assignments.changed_by IS 'user_accounts.user_id 참조 의도 (등록·수정 처리자)';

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
COMMENT ON TABLE function_permissions IS '역할별 화면 기능 권한. 조회·등록·수정·삭제·확인·인증·승인·승인취소·출력·엑셀·일괄처리 허용 여부를 독립적으로 저장한다.';
COMMENT ON COLUMN function_permissions.role_code IS 'roles.role_code 참조 의도 (권한 대상 역할)';
COMMENT ON COLUMN function_permissions.screen_id IS 'menus.screen_id 참조 의도 (권한 대상 화면)';
COMMENT ON COLUMN function_permissions.can_read IS 'Y:허용|N:차단';
COMMENT ON COLUMN function_permissions.can_create IS 'Y:허용|N:차단';
COMMENT ON COLUMN function_permissions.can_update IS 'Y:허용|N:차단';
COMMENT ON COLUMN function_permissions.can_delete IS 'Y:허용|N:차단';
COMMENT ON COLUMN function_permissions.can_confirm IS 'Y:허용|N:차단';
COMMENT ON COLUMN function_permissions.can_certify IS 'Y:허용|N:차단';
COMMENT ON COLUMN function_permissions.can_approve IS 'Y:허용|N:차단';
COMMENT ON COLUMN function_permissions.can_cancel_approve IS 'Y:허용|N:차단';
COMMENT ON COLUMN function_permissions.can_print IS 'Y:허용|N:차단';
COMMENT ON COLUMN function_permissions.can_excel IS 'Y:허용|N:차단';
COMMENT ON COLUMN function_permissions.can_batch IS 'Y:허용|N:차단';
COMMENT ON COLUMN function_permissions.use_yn IS 'Y:사용|N:미사용';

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
COMMENT ON TABLE data_scope_permissions IS '역할별 데이터 범위 권한. 본인, 소속학과, 단과대학, 담당업무, 전체 중 단일 범위와 조직·업무영역 조건을 서버 조회조건에 적용한다.';
COMMENT ON COLUMN data_scope_permissions.role_code IS 'roles.role_code 참조 의도 (범위 대상 역할)';
COMMENT ON COLUMN data_scope_permissions.scope_type IS 'SELF:본인|DEPARTMENT:소속학과|COLLEGE:단과대학|BUSINESS:담당업무|ALL:전체';
COMMENT ON COLUMN data_scope_permissions.organization_code IS 'organizations.organization_code 참조 의도 (범위 제한 조직)';
COMMENT ON COLUMN data_scope_permissions.business_area IS '담당업무 범위 조건 코드. BUSINESS 범위에서 서버 조회조건에 적용한다';
COMMENT ON COLUMN data_scope_permissions.use_yn IS 'Y:사용|N:미사용';

CREATE INDEX IF NOT EXISTS idx_position_assignments_code_date ON position_assignments(position_code, valid_from, valid_to);
CREATE INDEX IF NOT EXISTS idx_position_assignments_user_org ON position_assignments(user_id, organization_code);
CREATE INDEX IF NOT EXISTS idx_function_permissions_role_screen ON function_permissions(role_code, screen_id);
CREATE INDEX IF NOT EXISTS idx_data_scope_permissions_role ON data_scope_permissions(role_code);

INSERT INTO menus (menu_id, parent_menu_id, menu_name, menu_type, screen_id, url, icon, business_category, description, display_order, use_yn) VALUES
('MENU_POSITIONS','SYS_USER_ORG','보직 관리','SCREEN','SCR-CMN-POSITION-MGMT','/admin/position-assignments/manage','position','SYSTEM','보직코드·대상 사용자·소속조직·유효기간 관리',3,'Y'),
('MENU_FUNCTION_PERMISSIONS','SYS_ROLE_PERMISSION','기능 권한 관리','SCREEN','SCR-CMN-FUNCTION-PERM-MGMT','/admin/function-permissions/matrix','function-permission','SYSTEM','역할별 화면 기능 권한 관리',4,'Y'),
('MENU_DATA_SCOPE','SYS_ROLE_PERMISSION','데이터 범위 권한','SCREEN','SCR-CMN-DATA-SCOPE-MGMT','/admin/data-scope-permissions/manage','data-scope','SYSTEM','역할별 데이터 범위 유형과 조건 관리',5,'Y')
ON CONFLICT (menu_id) DO UPDATE SET parent_menu_id=EXCLUDED.parent_menu_id, menu_name=EXCLUDED.menu_name, screen_id=EXCLUDED.screen_id, url=EXCLUDED.url, display_order=EXCLUDED.display_order, use_yn='Y', updated_at=now();

INSERT INTO menu_permissions (target_type, target_id, menu_id, access_allowed, use_yn)
SELECT 'ROLE','R09',menu_id,'Y','Y' FROM menus WHERE menu_id IN ('MENU_POSITIONS','MENU_FUNCTION_PERMISSIONS','MENU_DATA_SCOPE')
ON CONFLICT (target_type, target_id, menu_id) DO UPDATE SET access_allowed='Y', use_yn='Y', updated_at=now();

INSERT INTO function_permissions (role_code, screen_id, can_read, can_create, can_update, can_delete, can_confirm, can_certify, can_approve, can_cancel_approve, can_print, can_excel, can_batch, use_yn)
SELECT 'R09', screen_id, 'Y','Y','Y','Y','Y','Y','Y','Y','Y','Y','Y','Y' FROM menus WHERE screen_id IS NOT NULL
ON CONFLICT (role_code, screen_id) DO UPDATE SET can_read='Y', can_create='Y', can_update='Y', can_delete='Y', can_confirm='Y', can_certify='Y', can_approve='Y', can_cancel_approve='Y', can_print='Y', can_excel='Y', can_batch='Y', use_yn='Y', updated_at=now();

INSERT INTO data_scope_permissions (role_code, scope_type, organization_code, business_area, use_yn) VALUES
('R09','ALL',NULL,NULL,'Y')
ON CONFLICT (role_code) DO UPDATE SET scope_type='ALL', organization_code=NULL, business_area=NULL, use_yn='Y', updated_at=now();

INSERT INTO position_assignments (position_code, user_id, organization_code, valid_from, valid_to, use_yn, changed_by, reason) VALUES
('DEPT_HEAD','user-p2001','CSE','2026-01-01','2026-12-31','Y','admin','2차 보직 관리 예시 시드')
ON CONFLICT DO NOTHING;
