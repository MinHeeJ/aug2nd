# CMS-1406 공통기능 1차 구현

한국교원대학교 교수업적평가시스템 시스템 관리 영역 중 1차 완료 목표 9개 기능을 Spring Boot 3.3 / MyBatis / PostgreSQL 16 / React 18 / Vite 5 / Docker Compose로 구현한다.

## 실행

```bash
docker compose -f infra/docker-compose.yml up --build
```

프론트엔드: http://localhost:3000
API health: 프론트엔드 nginx 경유 `curl -i http://localhost:3000/api/health`

## 기본 로그인

- 아이디: `admin`
- 비밀번호: `admin`
- 역할: `R09` 시스템관리자

로그인 후 다음 9개 화면 링크가 표시되어야 한다.

1. 사용자 관리 `/admin/users/search`
2. 조직 관리 `/admin/organizations/search`
3. 역할 관리 `/admin/roles/catalog`
4. 사용자 역할 관리 `/admin/user-roles/current`
5. 메뉴 권한 관리 `/admin/menu-permissions/matrix`
6. 메뉴 구조 관리 `/admin/menu-structure/tree`
7. 메뉴 정보 관리 `/admin/menu-info/catalog`
8. 코드그룹 관리 `/admin/code-groups/catalog`
9. 상세코드 관리 `/admin/detail-codes/by-group`

## 검증 명령

요청 계약상 코드 생성 중 장시간 명령은 실행하지 않았다. 로컬에서 다음 명령으로 검증한다.

```bash
mvn -f backend/pom.xml test
npm --prefix frontend install
npm --prefix frontend test -- --run
npm --prefix frontend run build
docker compose -f infra/docker-compose.yml config
docker compose -f infra/docker-compose.yml up --build
curl -i http://localhost:3000/api/health
curl -i -c /tmp/cms-cookie.txt -H 'Content-Type: application/json' -d '{"username":"admin","password":"admin"}' http://localhost:3000/api/auth/login
curl -i -b /tmp/cms-cookie.txt http://localhost:3000/api/auth/me
curl -i -b /tmp/cms-cookie.txt http://localhost:3000/api/navigation/menus
```

## 구현 메모

- KORUS 인사/조직 원천정보는 `korus_personnel_snapshots` 조회 전용 Mock snapshot으로 제공한다.
- 실제 SSO와 KORUS 연계는 각각 `AuthenticationPort`, `PersonnelInformationPort` 뒤에서 교체 가능하게 분리했다.
- 선택 필터는 MyBatis XML `<if>` 동적 predicate로만 추가하며 null-bound predicate 패턴을 사용하지 않는다.
- `REQ-027` 메뉴 권한 충돌 정책은 OQ로 유지하며 역할/조직/사용자 우선순위를 임의 확정하지 않았다.
- npm package-lock.json은 패키지 매니저 실행 금지 조건 때문에 생성하지 않았다. 의존성 설치 가능 환경에서 `npm --prefix frontend install`로 물질화해야 한다.
