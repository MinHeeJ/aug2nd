INSERT INTO organizations (organization_code, organization_name, organization_type, display_order, use_yn) VALUES
('KNUE','한국교원대학교','UNIVERSITY',1,'Y'),
('EDU','교육학부','COLLEGE',10,'Y'),
('CSE','컴퓨터교육과','DEPARTMENT',20,'Y'),
('ADMIN','교수지원과','OFFICE',30,'Y')
ON CONFLICT (organization_code) DO UPDATE SET organization_name=EXCLUDED.organization_name, organization_type=EXCLUDED.organization_type, updated_at=now();
INSERT INTO korus_personnel_snapshots (employee_no, name, organization_code, position_name, job_grade, employment_status, retirement_date, last_synced_at, status) VALUES
('P1001','김관리','ADMIN','팀장','직원','ACTIVE',NULL,now(),'ACTIVE'),
('P2001','이교수','CSE','교수','정교수','ACTIVE',NULL,now(),'ACTIVE'),
('P2002','박휴직','CSE','교수','부교수','LEAVE',NULL,now(),'ACTIVE')
ON CONFLICT (employee_no) DO UPDATE SET name=EXCLUDED.name, organization_code=EXCLUDED.organization_code, updated_at=now();
INSERT INTO user_accounts (user_id, employee_no, username, password_hash, system_use_yn, status) VALUES
('user-p2001','P2001','p2001','sha256:30c952fab122c3f5792c35ff5474f38e15dd2a6d13986023a63db47b2dc6362c','Y','ACTIVE'),
('user-p2002','P2002','p2002','sha256:30c952fab122c3f5792c35ff5474f38e15dd2a6d13986023a63db47b2dc6362c','N','INACTIVE')
ON CONFLICT (user_id) DO UPDATE SET system_use_yn=EXCLUDED.system_use_yn, status=EXCLUDED.status, updated_at=now();
INSERT INTO organization_relationship_history (organization_code, parent_organization_code, effective_start_date, changed_by, reason, status) VALUES
('EDU','KNUE',CURRENT_DATE,'admin','seed organization hierarchy','ACTIVE'),
('CSE','EDU',CURRENT_DATE,'admin','seed organization hierarchy','ACTIVE'),
('ADMIN','KNUE',CURRENT_DATE,'admin','seed organization hierarchy','ACTIVE')
ON CONFLICT DO NOTHING;
INSERT INTO organization_user_mappings (organization_code, user_id, position_name, effective_start_date, use_yn) VALUES
('CSE','user-p2001','교수',CURRENT_DATE,'Y'),
('CSE','user-p2002','교수',CURRENT_DATE,'Y')
ON CONFLICT DO NOTHING;
INSERT INTO user_role_assignments (user_id, role_code, assignment_source, valid_from, approver_user_id, status) VALUES
('user-p2001','R01','POSITION',CURRENT_DATE,'admin','ACTIVE')
ON CONFLICT DO NOTHING;
INSERT INTO code_groups (group_id, group_name, description, managing_department, use_yn) VALUES
('EMPLOYMENT_STATUS','재직상태','교직원 재직상태 코드','교수지원과','Y'),
('USE_YN','사용여부','공통 사용여부 코드','시스템관리','Y')
ON CONFLICT (group_id) DO UPDATE SET group_name=EXCLUDED.group_name, updated_at=now();
INSERT INTO detail_codes (group_id, code_value, code_name, parent_code_value, sort_order, additional_attributes, use_yn, valid_from) VALUES
('EMPLOYMENT_STATUS','ACTIVE','재직',NULL,1,'{}','Y',CURRENT_DATE),
('EMPLOYMENT_STATUS','LEAVE','휴직',NULL,2,'{}','Y',CURRENT_DATE),
('EMPLOYMENT_STATUS','RETIRED','퇴직',NULL,3,'{}','Y',CURRENT_DATE),
('USE_YN','Y','사용',NULL,1,'{}','Y',CURRENT_DATE),
('USE_YN','N','미사용',NULL,2,'{}','Y',CURRENT_DATE)
ON CONFLICT (group_id, code_value) DO UPDATE SET code_name=EXCLUDED.code_name, sort_order=EXCLUDED.sort_order, updated_at=now();
