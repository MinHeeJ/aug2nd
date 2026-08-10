INSERT INTO roles (role_code, role_name, purpose, assignment_criteria, default_data_scope, use_yn) VALUES
('R01','교원','본인 관련 업무 수행','교원 인사정보 기준','본인','Y'),
('R02','학과장','소속 학과 교원 관련 업무 확인','학과장 보직 기준','소속 학과','Y'),
('R03','단과대학(원) 행정실','단과대학 또는 대학원 행정 처리','행정실 담당자 기준','소속 대학','Y'),
('R04','교수지원과','기준정보와 평가 관련 행정 관리','교수지원과 담당자 기준','전체','Y'),
('R05','산학협력단','연구비·간접비·지식재산 자료 관리','산학협력단 담당자 기준','소관 자료','Y'),
('R06','입학인재관리과','입학·취업률 자료 관리','입학인재관리과 담당자 기준','소관 자료','Y'),
('R07','실적부서','담당 실적 자료 관리','실적부서 담당자 기준','소관 자료','Y'),
('R08','점수산출 감사자','산출 과정과 근거 조회','감사자 지정 기준','조회 전용','Y'),
('R09','시스템관리자','사용자·조직·메뉴·권한·코드 관리','시스템 관리자 지정','전체','Y')
ON CONFLICT (role_code) DO UPDATE SET role_name=EXCLUDED.role_name, purpose=EXCLUDED.purpose, updated_at=now();

INSERT INTO menus (menu_id, parent_menu_id, menu_name, menu_type, screen_id, url, icon, business_category, description, display_order, use_yn) VALUES
('SYS',NULL, '시스템 관리','ROOT',NULL,NULL,'settings','SYSTEM','시스템 관리 최상위 메뉴',1,'Y')
ON CONFLICT (menu_id) DO UPDATE SET parent_menu_id=NULL, menu_name=EXCLUDED.menu_name, updated_at=now();
INSERT INTO menus (menu_id, parent_menu_id, menu_name, menu_type, screen_id, url, icon, business_category, description, display_order, use_yn) VALUES
('SYS_USER_ORG','SYS','사용자·조직 관리','GROUP',NULL,NULL,'users','SYSTEM','사용자와 조직 관리',1,'Y'),
('SYS_ROLE_PERMISSION','SYS','역할·권한 관리','GROUP',NULL,NULL,'shield','SYSTEM','역할과 메뉴 권한 관리',2,'Y'),
('SYS_MENU','SYS','메뉴 관리','GROUP',NULL,NULL,'menu','SYSTEM','메뉴 구조와 실행정보 관리',3,'Y'),
('SYS_CODE','SYS','공통코드 관리','GROUP',NULL,NULL,'code','SYSTEM','공통코드 관리',4,'Y'),
('MENU_USERS','SYS_USER_ORG','사용자 관리','SCREEN','SCR-CMN-USER-LIST','/admin/users/search','user','SYSTEM','사용자 검색 및 사용여부 관리',1,'Y'),
('MENU_ORGS','SYS_USER_ORG','조직 관리','SCREEN','SCR-CMN-ORG-LIST','/admin/organizations/search','org','SYSTEM','조직 검색 및 계층 관리',2,'Y'),
('MENU_ROLES','SYS_ROLE_PERMISSION','역할 관리','SCREEN','SCR-CMN-ROLE-CATALOG','/admin/roles/catalog','role','SYSTEM','역할 기준정보 관리',1,'Y'),
('MENU_USER_ROLES','SYS_ROLE_PERMISSION','사용자 역할 관리','SCREEN','SCR-CMN-USER-ROLE-CURRENT','/admin/user-roles/current','user-role','SYSTEM','사용자 역할 부여와 회수',2,'Y'),
('MENU_PERMISSIONS','SYS_ROLE_PERMISSION','메뉴 권한 관리','SCREEN','SCR-CMN-MENU-PERM-MATRIX','/admin/menu-permissions/matrix','permission','SYSTEM','메뉴 접근 권한 관리',3,'Y'),
('MENU_STRUCTURE','SYS_MENU','메뉴 구조 관리','SCREEN','SCR-CMN-MENU-STRUCTURE-TREE','/admin/menu-structure/tree','tree','SYSTEM','메뉴 구조와 순서 관리',1,'Y'),
('MENU_INFO','SYS_MENU','메뉴 정보 관리','SCREEN','SCR-CMN-MENU-INFO-CATALOG','/admin/menu-info/catalog','info','SYSTEM','메뉴 실행정보 관리',2,'Y'),
('MENU_CODE_GROUPS','SYS_CODE','코드그룹 관리','SCREEN','SCR-CMN-CODE-GROUP-CATALOG','/admin/code-groups/catalog','code-group','SYSTEM','코드그룹 관리',1,'Y'),
('MENU_DETAIL_CODES','SYS_CODE','상세코드 관리','SCREEN','SCR-CMN-DETAIL-CODE-BY-GROUP','/admin/detail-codes/by-group','detail-code','SYSTEM','상세코드 관리',2,'Y')
ON CONFLICT (menu_id) DO UPDATE SET parent_menu_id=EXCLUDED.parent_menu_id, menu_name=EXCLUDED.menu_name, screen_id=EXCLUDED.screen_id, url=EXCLUDED.url, updated_at=now();

INSERT INTO menu_permissions (target_type, target_id, menu_id, access_allowed, use_yn)
SELECT 'ROLE','R09',menu_id,'Y','Y' FROM menus WHERE use_yn='Y'
ON CONFLICT (target_type, target_id, menu_id) DO UPDATE SET access_allowed='Y', use_yn='Y', updated_at=now();

INSERT INTO user_accounts (user_id, employee_no, username, password_hash, system_use_yn, status) VALUES
('admin', NULL, 'admin', 'sha256:8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918', 'Y', 'ACTIVE')
ON CONFLICT (user_id) DO UPDATE SET username=EXCLUDED.username, password_hash=EXCLUDED.password_hash, system_use_yn='Y', status='ACTIVE', updated_at=now();
INSERT INTO user_role_assignments (user_id, role_code, assignment_source, valid_from, approver_user_id, status)
VALUES ('admin','R09','MANUAL',CURRENT_DATE,'admin','ACTIVE')
ON CONFLICT DO NOTHING;
INSERT INTO user_role_assignment_history (assignment_id, user_id, role_code, action_type, approver_user_id, valid_from, processed_by, reason)
SELECT assignment_id, user_id, role_code, 'ASSIGN', approver_user_id, valid_from, 'admin', 'seed admin R09 assignment'
FROM user_role_assignments WHERE user_id='admin' AND role_code='R09'
ON CONFLICT DO NOTHING;
