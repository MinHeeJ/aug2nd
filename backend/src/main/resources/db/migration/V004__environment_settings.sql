CREATE TABLE IF NOT EXISTS environment_settings (
  setting_id varchar(50) PRIMARY KEY,
  session_idle_minutes integer NOT NULL,
  page_size integer NOT NULL,
  default_search_period_days integer NOT NULL,
  bulk_query_threshold_count integer NOT NULL,
  long_task_notice_threshold_minutes integer NOT NULL,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CHECK (session_idle_minutes > 0),
  CHECK (page_size > 0),
  CHECK (default_search_period_days > 0),
  CHECK (bulk_query_threshold_count > 0),
  CHECK (long_task_notice_threshold_minutes > 0)
);
COMMENT ON TABLE environment_settings IS '공통 환경설정 현재값. 세션 유휴시간, 조회 기본값, 대량조회 기준, 장시간작업 안내 기준을 단일 공통 설정으로 저장한다.';
COMMENT ON COLUMN environment_settings.setting_id IS '공통 환경설정 식별자. 현재 COMMON 단일 행을 애플리케이션에서 관리한다.';
COMMENT ON COLUMN environment_settings.session_idle_minutes IS '세션 유휴시간 분 단위.';
COMMENT ON COLUMN environment_settings.page_size IS '사용자 조회화면 기본 페이지당 조회건수.';
COMMENT ON COLUMN environment_settings.default_search_period_days IS '사용자 조회화면 기본 검색기간 일 단위.';
COMMENT ON COLUMN environment_settings.bulk_query_threshold_count IS '대량조회 안내 기준 건수.';
COMMENT ON COLUMN environment_settings.long_task_notice_threshold_minutes IS '장시간작업 안내 기준 분 단위.';

CREATE INDEX IF NOT EXISTS idx_environment_settings_updated_at ON environment_settings(updated_at);

INSERT INTO environment_settings (
  setting_id,
  session_idle_minutes,
  page_size,
  default_search_period_days,
  bulk_query_threshold_count,
  long_task_notice_threshold_minutes
) VALUES ('COMMON', 30, 20, 30, 1000, 10)
ON CONFLICT (setting_id) DO NOTHING;

INSERT INTO menus (menu_id, parent_menu_id, menu_name, menu_type, screen_id, url, icon, business_category, description, display_order, use_yn) VALUES
('MENU_ENV_SETTINGS','SYS','공통 환경설정','SCREEN','SCR-CMN-CONFIG-LIST','/admin/common/environment-settings','settings','SYSTEM','공통 환경설정 조회 및 모달 수정',5,'Y')
ON CONFLICT (menu_id) DO UPDATE SET parent_menu_id=EXCLUDED.parent_menu_id, menu_name=EXCLUDED.menu_name, screen_id=EXCLUDED.screen_id, url=EXCLUDED.url, description=EXCLUDED.description, display_order=EXCLUDED.display_order, use_yn='Y', updated_at=now();

INSERT INTO menu_permissions (target_type, target_id, menu_id, access_allowed, use_yn)
VALUES ('ROLE','R09','MENU_ENV_SETTINGS','Y','Y')
ON CONFLICT (target_type, target_id, menu_id) DO UPDATE SET access_allowed='Y', use_yn='Y', updated_at=now();
