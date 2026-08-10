CREATE TABLE IF NOT EXISTS common_configuration (
  config_key varchar(80) PRIMARY KEY,
  config_name varchar(120) NOT NULL,
  config_value varchar(255) NOT NULL,
  value_unit varchar(40),
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_common_configuration_name ON common_configuration(config_name);

MERGE INTO common_configuration (config_key, config_name, config_value, value_unit) KEY(config_key) VALUES
('세션 유휴시간', '세션 유휴시간', '30', '분'),
('페이지당 조회건수', '페이지당 조회건수', '20', '건'),
('기본 검색기간', '기본 검색기간', '30', '일'),
('대량조회 기준건수', '대량조회 기준건수', '1000', '건'),
('장시간작업 안내 기준', '장시간작업 안내 기준', '60', '초');

MERGE INTO menus (menu_id, parent_menu_id, menu_name, menu_type, screen_id, url, icon, business_category, description, display_order, use_yn, updated_at) KEY(menu_id) VALUES
('SYS_SETTINGS','SYS','시스템 설정','GROUP',NULL,NULL,'settings','SYSTEM','시스템 공통 환경설정 관리',5,'Y', CURRENT_TIMESTAMP),
('MENU_COMMON_CONFIGS','SYS_SETTINGS','공통 환경설정','SCREEN','SCR-COMMON-CONFIGURATION-MANAGEMENT','/admin/common-configurations','sliders','SYSTEM','공통 환경설정 목록 및 상세 모달 수정',1,'Y', CURRENT_TIMESTAMP);

MERGE INTO menu_permissions (target_type, target_id, menu_id, access_allowed, use_yn, updated_at) KEY(target_type, target_id, menu_id) VALUES
('ROLE','R09','SYS_SETTINGS','Y','Y', CURRENT_TIMESTAMP),
('ROLE','R09','MENU_COMMON_CONFIGS','Y','Y', CURRENT_TIMESTAMP);
