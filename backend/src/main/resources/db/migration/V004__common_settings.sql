CREATE TABLE IF NOT EXISTS common_settings (
  setting_key varchar(50) PRIMARY KEY,
  setting_name varchar(200) NOT NULL,
  setting_value varchar(100) NOT NULL,
  unit varchar(50) NOT NULL,
  description text,
  value_type varchar(20) NOT NULL CHECK (value_type IN ('INTEGER')),
  min_value integer NOT NULL,
  max_value integer NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  use_yn char(1) NOT NULL DEFAULT 'Y' CHECK (use_yn IN ('Y','N')),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CHECK (min_value <= max_value)
);
COMMENT ON TABLE common_settings IS '공통 환경설정 현재값. 세션 유휴시간, 페이지당 조회건수, 기본 검색기간, 대량조회 기준건수, 장시간작업 안내 기준을 사용자/업무별 예외 없이 시스템 공통값으로 관리한다.';
COMMENT ON COLUMN common_settings.setting_key IS 'SESSION_IDLE_MINUTES:세션유휴시간|PAGE_SIZE:페이지당조회건수|DEFAULT_SEARCH_PERIOD_DAYS:기본검색기간|BULK_QUERY_THRESHOLD:대량조회기준건수|LONG_TASK_NOTICE_SECONDS:장시간작업안내기준';
COMMENT ON COLUMN common_settings.value_type IS 'INTEGER:정수';
COMMENT ON COLUMN common_settings.use_yn IS 'Y:사용|N:미사용';

CREATE INDEX IF NOT EXISTS idx_common_settings_display_order ON common_settings(display_order);

INSERT INTO common_settings (setting_key, setting_name, setting_value, unit, description, value_type, min_value, max_value, display_order, use_yn) VALUES
('SESSION_IDLE_MINUTES','세션 유휴시간','30','분','사용자 조작이 없을 때 세션을 유지하는 시간입니다. 저장 후 신규 로그인 세션부터 적용됩니다.','INTEGER',5,480,1,'Y'),
('PAGE_SIZE','페이지당 조회건수','20','건','목록 화면에서 한 페이지에 조회하는 기본 건수입니다.','INTEGER',10,100,2,'Y'),
('DEFAULT_SEARCH_PERIOD_DAYS','기본 검색기간','30','일','기간 검색 조건의 기본 조회 범위입니다.','INTEGER',1,365,3,'Y'),
('BULK_QUERY_THRESHOLD','대량조회 기준건수','1000','건','대량조회로 판단하는 결과 건수 기준입니다.','INTEGER',100,10000,4,'Y'),
('LONG_TASK_NOTICE_SECONDS','장시간작업 안내 기준','60','초','사용자에게 장시간 작업 안내를 표시하는 처리 시간 기준입니다.','INTEGER',10,3600,5,'Y')
ON CONFLICT (setting_key) DO UPDATE SET setting_name=EXCLUDED.setting_name, unit=EXCLUDED.unit, description=EXCLUDED.description, value_type=EXCLUDED.value_type, min_value=EXCLUDED.min_value, max_value=EXCLUDED.max_value, display_order=EXCLUDED.display_order, use_yn=EXCLUDED.use_yn, updated_at=now();

INSERT INTO menus (menu_id, parent_menu_id, menu_name, menu_type, screen_id, url, icon, business_category, description, display_order, use_yn) VALUES
('SYS_ENV','SYS','시스템 환경설정','GROUP',NULL,NULL,'sliders','SYSTEM','시스템 공통 환경설정 관리',5,'Y'),
('MENU_COMMON_SETTINGS','SYS_ENV','공통 환경설정','SCREEN','CMN-FR-019','/admin/common-settings','settings','SYSTEM','세션 유휴시간, 페이지당 조회건수, 기본 검색기간, 대량조회 기준, 장시간작업 안내 기준 관리',1,'Y')
ON CONFLICT (menu_id) DO UPDATE SET parent_menu_id=EXCLUDED.parent_menu_id, menu_name=EXCLUDED.menu_name, menu_type=EXCLUDED.menu_type, screen_id=EXCLUDED.screen_id, url=EXCLUDED.url, icon=EXCLUDED.icon, business_category=EXCLUDED.business_category, description=EXCLUDED.description, display_order=EXCLUDED.display_order, use_yn=EXCLUDED.use_yn, updated_at=now();

INSERT INTO menu_permissions (target_type, target_id, menu_id, access_allowed, use_yn)
SELECT 'ROLE','R09',menu_id,'Y','Y' FROM menus WHERE menu_id IN ('SYS_ENV','MENU_COMMON_SETTINGS')
ON CONFLICT (target_type, target_id, menu_id) DO UPDATE SET access_allowed='Y', use_yn='Y', updated_at=now();
