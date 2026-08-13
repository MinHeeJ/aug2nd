CREATE TABLE IF NOT EXISTS roles (
  role_code varchar(3) PRIMARY KEY,
  role_name varchar(100) NOT NULL,
  purpose text,
  assignment_criteria text,
  default_data_scope text,
  use_yn char(1) NOT NULL DEFAULT 'Y' CHECK (use_yn IN ('Y','N')),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
COMMENT ON TABLE roles IS '시스템 업무 역할 기준정보. R01부터 R09까지 역할 목적과 부여 기준을 관리한다.';
COMMENT ON COLUMN roles.role_code IS 'R01:교원|R02:학과장|R03:단과대학행정실|R04:교수지원과|R05:산학협력단|R06:입학인재관리과|R07:실적부서|R08:점수산출감사자|R09:시스템관리자';
COMMENT ON COLUMN roles.use_yn IS 'Y:사용|N:미사용';

CREATE TABLE IF NOT EXISTS organizations (
  organization_code varchar(30) PRIMARY KEY,
  organization_name varchar(200) NOT NULL,
  organization_type varchar(30) NOT NULL CHECK (organization_type IN ('UNIVERSITY','GRADUATE_SCHOOL','COLLEGE','DEPARTMENT','OFFICE')),
  display_order integer NOT NULL DEFAULT 0,
  use_yn char(1) NOT NULL DEFAULT 'Y' CHECK (use_yn IN ('Y','N')),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
COMMENT ON TABLE organizations IS 'KORUS Mock snapshot 기반 조직 기준정보. 조직 식별정보를 조회하고 로컬 표시 및 사용여부를 관리한다.';
COMMENT ON COLUMN organizations.organization_type IS 'UNIVERSITY:대학교|GRADUATE_SCHOOL:대학원|COLLEGE:단과대학|DEPARTMENT:학과|OFFICE:부서';
COMMENT ON COLUMN organizations.use_yn IS 'Y:사용|N:미사용';

CREATE TABLE IF NOT EXISTS korus_personnel_snapshots (
  employee_no varchar(30) PRIMARY KEY,
  name varchar(100) NOT NULL,
  organization_code varchar(30) REFERENCES organizations(organization_code),
  position_name varchar(100),
  job_grade varchar(100),
  employment_status varchar(30) NOT NULL CHECK (employment_status IN ('ACTIVE','LEAVE','RETIRED')),
  retirement_date date,
  last_synced_at timestamp NOT NULL DEFAULT now(),
  status varchar(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
COMMENT ON TABLE korus_personnel_snapshots IS 'KORUS 교직원 조회 전용 Mock snapshot. 로컬 실행에서 외부 KORUS를 대체하며 애플리케이션 수정 경로를 제공하지 않는다.';
COMMENT ON COLUMN korus_personnel_snapshots.employment_status IS 'ACTIVE:재직|LEAVE:휴직|RETIRED:퇴직';
COMMENT ON COLUMN korus_personnel_snapshots.status IS 'ACTIVE:활성|INACTIVE:비활성';

CREATE TABLE IF NOT EXISTS user_accounts (
  user_id varchar(50) PRIMARY KEY,
  employee_no varchar(30) UNIQUE REFERENCES korus_personnel_snapshots(employee_no),
  username varchar(50) UNIQUE NOT NULL,
  password_hash varchar(255) NOT NULL,
  system_use_yn char(1) NOT NULL DEFAULT 'Y' CHECK (system_use_yn IN ('Y','N')),
  status varchar(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE','DELETED')),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
COMMENT ON TABLE user_accounts IS '로컬 시스템 사용자 계정. KORUS 원천 인사정보와 분리하여 로그인, 시스템 사용여부, 계정 상태를 관리한다.';
COMMENT ON COLUMN user_accounts.system_use_yn IS 'Y:사용|N:미사용';
COMMENT ON COLUMN user_accounts.status IS 'ACTIVE:활성|INACTIVE:비활성|DELETED:삭제';

CREATE TABLE IF NOT EXISTS user_account_change_history (
  history_id bigserial PRIMARY KEY,
  user_id varchar(50) NOT NULL REFERENCES user_accounts(user_id),
  changed_field varchar(100) NOT NULL,
  before_value text,
  after_value text,
  changed_by varchar(50) NOT NULL REFERENCES user_accounts(user_id),
  changed_at timestamp NOT NULL DEFAULT now(),
  reason text,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
COMMENT ON TABLE user_account_change_history IS '사용자 계정 변경 이력. 시스템 사용여부와 상태 변경 전후 값, 처리자, 처리일시, 사유를 보존한다.';
COMMENT ON COLUMN user_account_change_history.changed_by IS 'user_accounts.user_id 참조 의도 (처리자)';

CREATE TABLE IF NOT EXISTS organization_relationship_history (
  relationship_id bigserial PRIMARY KEY,
  organization_code varchar(30) NOT NULL REFERENCES organizations(organization_code),
  parent_organization_code varchar(30) REFERENCES organizations(organization_code),
  effective_start_date date NOT NULL,
  effective_end_date date,
  changed_by varchar(50) NOT NULL REFERENCES user_accounts(user_id),
  reason text,
  status varchar(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CHECK (effective_end_date IS NULL OR effective_end_date >= effective_start_date)
);
COMMENT ON TABLE organization_relationship_history IS '조직 상하위 관계 변경 이력. 관계 적용기간과 처리자 정보를 보존하여 조직 개편 추적에 사용한다.';
COMMENT ON COLUMN organization_relationship_history.status IS 'ACTIVE:활성|INACTIVE:비활성';

CREATE TABLE IF NOT EXISTS organization_user_mappings (
  mapping_id bigserial PRIMARY KEY,
  organization_code varchar(30) NOT NULL REFERENCES organizations(organization_code),
  user_id varchar(50) NOT NULL REFERENCES user_accounts(user_id),
  position_name varchar(100),
  effective_start_date date NOT NULL,
  effective_end_date date,
  use_yn char(1) NOT NULL DEFAULT 'Y' CHECK (use_yn IN ('Y','N')),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
COMMENT ON TABLE organization_user_mappings IS '조직별 사용자 보직 매핑. 사용자 목록의 보직 표시와 조직 사용자 관계 확인에 사용한다.';
COMMENT ON COLUMN organization_user_mappings.use_yn IS 'Y:사용|N:미사용';

CREATE TABLE IF NOT EXISTS user_role_assignments (
  assignment_id bigserial PRIMARY KEY,
  user_id varchar(50) NOT NULL REFERENCES user_accounts(user_id),
  role_code varchar(3) NOT NULL REFERENCES roles(role_code),
  assignment_source varchar(20) NOT NULL CHECK (assignment_source IN ('POSITION','MANUAL')),
  valid_from date NOT NULL,
  valid_to date,
  approver_user_id varchar(50) REFERENCES user_accounts(user_id),
  status varchar(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','REVOKED','EXPIRED')),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CHECK (valid_to IS NULL OR valid_to >= valid_from)
);
COMMENT ON TABLE user_role_assignments IS '사용자 역할 배정 현재/이력성 데이터. 역할 유효기간, 승인자, 보직 기반 또는 수동 부여 구분을 관리한다.';
COMMENT ON COLUMN user_role_assignments.assignment_source IS 'POSITION:보직기반|MANUAL:수동';
COMMENT ON COLUMN user_role_assignments.status IS 'ACTIVE:활성|REVOKED:회수|EXPIRED:만료';

CREATE TABLE IF NOT EXISTS user_role_assignment_history (
  history_id bigserial PRIMARY KEY,
  assignment_id bigint REFERENCES user_role_assignments(assignment_id),
  user_id varchar(50) NOT NULL REFERENCES user_accounts(user_id),
  role_code varchar(3) NOT NULL REFERENCES roles(role_code),
  action_type varchar(20) NOT NULL CHECK (action_type IN ('ASSIGN','CHANGE','REVOKE')),
  approver_user_id varchar(50) REFERENCES user_accounts(user_id),
  valid_from date,
  valid_to date,
  processed_by varchar(50) NOT NULL REFERENCES user_accounts(user_id),
  processed_at timestamp NOT NULL DEFAULT now(),
  reason text,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
COMMENT ON TABLE user_role_assignment_history IS '사용자 역할 처리 이력. 역할 부여, 변경, 회수의 처리자와 처리일시를 감사 가능하게 보존한다.';
COMMENT ON COLUMN user_role_assignment_history.action_type IS 'ASSIGN:부여|CHANGE:변경|REVOKE:회수';

CREATE TABLE IF NOT EXISTS menus (
  menu_id varchar(50) PRIMARY KEY,
  parent_menu_id varchar(50) REFERENCES menus(menu_id),
  menu_name varchar(200) NOT NULL,
  menu_type varchar(20) NOT NULL CHECK (menu_type IN ('ROOT','GROUP','SCREEN')),
  screen_id varchar(100),
  url varchar(255),
  icon varchar(100),
  business_category varchar(100),
  description text,
  display_order integer NOT NULL DEFAULT 0,
  use_yn char(1) NOT NULL DEFAULT 'Y' CHECK (use_yn IN ('Y','N')),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CHECK (parent_menu_id IS NULL OR parent_menu_id <> menu_id)
);
COMMENT ON TABLE menus IS '시스템 메뉴 구조와 실행정보. 메뉴 계층, 화면 URL, 화면ID, 아이콘, 업무구분을 관리한다.';
COMMENT ON COLUMN menus.menu_type IS 'ROOT:대메뉴|GROUP:중메뉴|SCREEN:화면';
COMMENT ON COLUMN menus.use_yn IS 'Y:사용|N:미사용';

CREATE TABLE IF NOT EXISTS menu_permissions (
  permission_id bigserial PRIMARY KEY,
  target_type varchar(20) NOT NULL CHECK (target_type IN ('ROLE','ORGANIZATION','USER')),
  target_id varchar(50) NOT NULL,
  menu_id varchar(50) NOT NULL REFERENCES menus(menu_id),
  access_allowed char(1) NOT NULL DEFAULT 'N' CHECK (access_allowed IN ('Y','N')),
  use_yn char(1) NOT NULL DEFAULT 'Y' CHECK (use_yn IN ('Y','N')),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  UNIQUE (target_type, target_id, menu_id)
);
COMMENT ON TABLE menu_permissions IS '메뉴 접근 권한 설정. 역할, 조직, 사용자 대상별 화면 메뉴 접근 허용 여부를 저장한다.';
COMMENT ON COLUMN menu_permissions.target_type IS 'ROLE:역할|ORGANIZATION:조직|USER:사용자';
COMMENT ON COLUMN menu_permissions.access_allowed IS 'Y:허용|N:차단';
COMMENT ON COLUMN menu_permissions.use_yn IS 'Y:사용|N:미사용';

CREATE TABLE IF NOT EXISTS code_groups (
  group_id varchar(50) PRIMARY KEY,
  group_name varchar(200) NOT NULL,
  description text,
  managing_department varchar(200),
  use_yn char(1) NOT NULL DEFAULT 'Y' CHECK (use_yn IN ('Y','N')),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
COMMENT ON TABLE code_groups IS '공통 코드그룹 기준정보. 코드그룹 명칭, 설명, 관리부서, 사용여부를 관리한다.';
COMMENT ON COLUMN code_groups.use_yn IS 'Y:사용|N:미사용';

CREATE TABLE IF NOT EXISTS detail_codes (
  group_id varchar(50) NOT NULL REFERENCES code_groups(group_id),
  code_value varchar(50) NOT NULL,
  code_name varchar(200) NOT NULL,
  parent_code_value varchar(50),
  sort_order integer NOT NULL DEFAULT 0,
  additional_attributes jsonb,
  use_yn char(1) NOT NULL DEFAULT 'Y' CHECK (use_yn IN ('Y','N')),
  valid_from date,
  valid_to date,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, code_value),
  CHECK (valid_to IS NULL OR valid_from IS NULL OR valid_to >= valid_from)
);
COMMENT ON TABLE detail_codes IS '공통 상세코드 기준정보. 코드값, 코드명, 상위코드, 정렬순서, 추가속성, 유효기간을 관리한다.';
COMMENT ON COLUMN detail_codes.use_yn IS 'Y:사용|N:미사용';

CREATE TABLE IF NOT EXISTS sessions (
  session_id varchar(128) PRIMARY KEY,
  user_id varchar(50) NOT NULL REFERENCES user_accounts(user_id),
  expires_at timestamp NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','EXPIRED','REVOKED')),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
COMMENT ON TABLE sessions IS '로컬 인증 세션. HttpOnly SameSite=Lax 쿠키와 연결된 사용자 세션 상태와 만료시각을 관리한다.';
COMMENT ON COLUMN sessions.status IS 'ACTIVE:활성|EXPIRED:만료|REVOKED:회수';

CREATE INDEX IF NOT EXISTS idx_user_accounts_employee_no ON user_accounts(employee_no);
CREATE INDEX IF NOT EXISTS idx_korus_personnel_org ON korus_personnel_snapshots(organization_code);
CREATE INDEX IF NOT EXISTS idx_user_role_user ON user_role_assignments(user_id, status);
CREATE INDEX IF NOT EXISTS idx_menu_permissions_target ON menu_permissions(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_menus_parent ON menus(parent_menu_id, display_order);
CREATE INDEX IF NOT EXISTS idx_detail_codes_group ON detail_codes(group_id, sort_order);

-- CMS-1427 aug2nd position/function/data scope schema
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
