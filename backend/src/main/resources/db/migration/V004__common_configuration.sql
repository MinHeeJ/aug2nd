CREATE TABLE IF NOT EXISTS common_configuration (
  config_key varchar(80) PRIMARY KEY,
  config_name varchar(120) NOT NULL,
  config_value varchar(255) NOT NULL,
  value_unit varchar(40),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE common_configuration IS '공통 환경설정 현재값. 세션 유휴시간, 페이지당 조회건수, 기본 검색기간, 대량조회 기준건수, 장시간작업 안내 기준을 저장하고 재조회한다.';
COMMENT ON COLUMN common_configuration.config_key IS '원문 환경설정 항목명 기반 식별자';
COMMENT ON COLUMN common_configuration.config_value IS '공통 환경설정 현재값. CommonService.updateCommonConfiguration 저장 시 대상 config_key 행만 갱신';
COMMENT ON COLUMN common_configuration.value_unit IS '공통 환경설정 단위 표시. 초기 seed 값 기준으로 표시하며 값 저장 시 애플리케이션에서 임의 변경하지 않음';
CREATE INDEX IF NOT EXISTS idx_common_configuration_name ON common_configuration(config_name);

INSERT INTO common_configuration (config_key, config_name, config_value, value_unit) VALUES
('세션 유휴시간', '세션 유휴시간', '30', '분'),
('페이지당 조회건수', '페이지당 조회건수', '20', '건'),
('기본 검색기간', '기본 검색기간', '30', '일'),
('대량조회 기준건수', '대량조회 기준건수', '1000', '건'),
('장시간작업 안내 기준', '장시간작업 안내 기준', '60', '초')
ON CONFLICT (config_key) DO NOTHING;

INSERT INTO menus (menu_id, parent_menu_id, menu_name, menu_type, screen_id, url, icon, business_category, description, display_order, use_yn) VALUES
('SYS_SETTINGS','SYS','시스템 설정','GROUP',NULL,NULL,'settings','SYSTEM','시스템 공통 환경설정 관리',5,'Y'),
('MENU_COMMON_CONFIGS','SYS_SETTINGS','공통 환경설정','SCREEN','SCR-COMMON-CONFIGURATION-MANAGEMENT','/admin/common-configurations','sliders','SYSTEM','공통 환경설정 목록 및 상세 모달 수정',1,'Y')
ON CONFLICT (menu_id) DO UPDATE SET parent_menu_id=EXCLUDED.parent_menu_id, menu_name=EXCLUDED.menu_name, screen_id=EXCLUDED.screen_id, url=EXCLUDED.url, display_order=EXCLUDED.display_order, use_yn=EXCLUDED.use_yn, updated_at=now();

INSERT INTO menu_permissions (target_type, target_id, menu_id, access_allowed, use_yn)
SELECT 'ROLE','R09',menu_id,'Y','Y' FROM menus WHERE menu_id IN ('SYS_SETTINGS','MENU_COMMON_CONFIGS')
ON CONFLICT (target_type, target_id, menu_id) DO UPDATE SET access_allowed='Y', use_yn='Y', updated_at=now();
