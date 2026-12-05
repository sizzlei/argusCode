<p align="center">
  <img src="docs/assets/logo.svg" width="96" alt="ArgusCode 로고">
</p>

<h1 align="center">ArgusCode</h1>

<p align="center">
  실행계획을 읽고, 데드락을 풀고, DDL을 검토하는 <b>DBA를 위한 가벼운 데스크톱 편집기</b><br>
  SQL · Markdown · JSON · YAML · mongosh · Shell — macOS · Windows
</p>

<p align="center">
  <a href="https://github.com/sizzlei/argusCode/releases/latest"><img src="https://img.shields.io/github/v/release/sizzlei/argusCode?label=release" alt="최신 릴리스"></a>
  <a href="https://github.com/sizzlei/argusCode/actions/workflows/build.yml"><img src="https://github.com/sizzlei/argusCode/actions/workflows/build.yml/badge.svg" alt="build"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/sizzlei/argusCode" alt="MIT License"></a>
</p>

<p align="center">
  <a href="https://sizzlei.github.io/argusCode/">소개 페이지</a> ·
  <a href="https://github.com/sizzlei/argusCode/releases/latest">내려받기</a> ·
  <a href="https://sizzlei.github.io/argusCode/start.html">시작하기</a> ·
  <a href="https://sizzlei.github.io/argusCode/ddl-rules.html">DDL 규칙 작성 가이드</a>
</p>

![ArgusCode 화면 — 폴더 트리, 분할 편집기, 폴더의 DDL에서 읽은 테이블 정보 호버](docs/assets/screenshots/overview.png)

## 한눈에 보기

- **실행계획** — MySQL · PostgreSQL · Oracle · MongoDB/DocumentDB의 EXPLAIN 결과를 붙여 넣으면 트리로 보여주고 풀스캔·정렬·추정 오차를 경고합니다.
- **데드락 분석** — InnoDB STATUS, PostgreSQL 서버 로그, ORA-00060 트레이스에서 트랜잭션·락·대기 관계와 원인을 정리합니다.
- **DDL 검토** — 팀 규칙(YAML, 44개 검사)으로 CREATE / ALTER / INDEX를 검토하고, 온라인 DDL 영향과 롤백 스크립트를 만듭니다.
- **SQL 편집** — 대소문자를 유지하는 정렬(왼쪽 정렬 / River), 폴더 DDL 기반 자동완성·호버·정의로 이동, 문법 검사.
- **MongoDB** — mongosh 스크립트 자동완성·정렬, 프로파일러·슬로우 로그의 명령을 mongosh 쿼리로 변환.
- **가벼움** — Go + [Wails v2](https://wails.io) 셸이 OS 기본 WebView(macOS WKWebView, Windows WebView2)를 사용해 Electron보다 작고 빠릅니다. 편집기 엔진은 [CodeMirror 6](https://codemirror.net), 프론트엔드는 프레임워크 없는 Vite + TypeScript입니다.

| 실행계획 | 데드락 분석 |
| --- | --- |
| ![실행계획 패널](docs/assets/screenshots/plan.png) | ![데드락 분석](docs/assets/screenshots/deadlock.png) |

| DDL 검토 | 온라인 DDL 영향 |
| --- | --- |
| ![DDL 검토 패널](docs/assets/screenshots/ddl-review.png) | ![온라인 DDL 영향](docs/assets/screenshots/ddl-impact.png) |

## 목차

- [설치](#설치)
- [문서](#문서)
- [기능](#기능)
- [단축키](#단축키)
- [개발](#개발)
- [빌드와 배포](#빌드와-배포)
- [구조](#구조)
- [로드맵 아이디어](#로드맵-아이디어)

## 설치

[Releases](https://github.com/sizzlei/argusCode/releases/latest)에서 운영체제에 맞는 파일을 받습니다.

| OS | 파일 |
| --- | --- |
| macOS (Apple Silicon / Intel) | [`ArgusCode-macos-universal.zip`](https://github.com/sizzlei/argusCode/releases/latest/download/ArgusCode-macos-universal.zip) |
| Windows 10/11 (x64) | [`ArgusCode-windows-amd64.zip`](https://github.com/sizzlei/argusCode/releases/latest/download/ArgusCode-windows-amd64.zip) |

- **macOS**: 아직 Apple 공증을 받지 않은 앱입니다. 처음 실행 시 차단되면 시스템 설정 → 개인정보 보호 및 보안 → **그래도 열기**를 선택하거나 `xattr -dr com.apple.quarantine /Applications/ArgusCode.app`을 실행하세요.
- **Windows**: SmartScreen 경고가 나오면 **추가 정보 → 실행**을 선택하세요.
- 설치 후에는 앱이 새 버전을 알려 주고, 앱 안에서 내려받아 설치합니다.
- 명령줄에서 폴더나 파일을 넘겨 열 수 있습니다: `ArgusCode ~/work/sql`

## 문서

사용법과 DDL 검토 규칙 작성 가이드는 GitHub Pages에 있습니다 → <https://sizzlei.github.io/argusCode/>

| 문서 | 내용 |
| --- | --- |
| [시작하기](https://sizzlei.github.io/argusCode/start.html) | 설치, 주요 기능, 자주 쓰는 단축키 |
| [DDL 검토 사용법](https://sizzlei.github.io/argusCode/ddl-review.html) | 규칙 파일 지정, 검토 패널, 온라인 DDL 영향, 롤백 스크립트 |
| [규칙 작성 가이드](https://sizzlei.github.io/argusCode/ddl-rules.html) | 규칙 파일(YAML) 형식과 예시 |
| [검사 목록](https://sizzlei.github.io/argusCode/ddl-checks.html) | 규칙에 쓸 수 있는 44개 검사 — `frontend/src/ddlrules.ts`에서 `npm run docs`로 생성 (테스트가 최신인지 확인) |
| [데드락 분석](https://sizzlei.github.io/argusCode/deadlock.html) | 붙여 넣을 기록, 화면 읽는 법 |

문서 원본은 `docs/` 폴더입니다. 문서의 스크린샷은 `npm run screenshots`(frontend, Playwright 필요)로 다시 찍습니다 — 브라우저 모의 백엔드의 예시 파일로 앱을 띄워 `docs/assets/screenshots/`에 저장합니다. 저장소 Settings → Pages → *Deploy from a branch* · `main` · `/docs`로 게시합니다.

소개 페이지(`docs/index.html`)는 독립 HTML이고, 나머지 문서(`.md`)는 Jekyll이 `docs/_layouts/default.html` 틀에 넣어 만듭니다. 테마는 쓰지 않으며 두 쪽 모두 `docs/assets/site.css`를 함께 씁니다. 왼쪽 문서 목록은 각 문서의 `nav_order` 순서입니다.

## 기능

### DB 진단 도구

**실행계획**

`⌥⌘E` — 붙여 넣은 실행계획을 오른쪽 패널에 트리로 표시. MySQL `FORMAT=JSON`(v1·v2)·`FORMAT=TREE`·`EXPLAIN ANALYZE`, PostgreSQL `FORMAT JSON`·텍스트(ANALYZE 포함), Oracle `DBMS_XPLAN.DISPLAY`·`DISPLAY_CURSOR`(`ALLSTATS LAST` 실제 실행값, 조건절·Buffers·파티션·임시 공간·적응형 계획 표시), MongoDB·DocumentDB `explain()`(queryPlanner/executionStats, find·aggregate·샤드, mongosh 출력 그대로) 자동 인식, mysql/psql 표 테두리 자동 제거. 노드별 비용·예상/실제 행·시간·반복, 자체 비용(시간) 막대, 풀스캔·filesort·임시 테이블·디스크 정렬·행 추정 오차·과다 검사(검사 문서 대비 반환 문서) 경고, 가장 무거운 노드 표시, 클릭하면 원문 줄로 이동

**데드락 분석**

`⌥⌘E` — 데드락 기록을 붙여 넣으면 같은 오른쪽 패널에 트랜잭션별 SQL·보유 락·대기 락, 대기 관계(순환), 롤백된 쪽, 원인 분석을 표시. MySQL `SHOW ENGINE INNODB STATUS`(LATEST DETECTED DEADLOCK)·`innodb_print_all_deadlocks` 에러 로그(레코드 키 값을 PK·인덱스 값으로 해석, 갭/넥스트키/INSERT 의도 락 구분), PostgreSQL 서버 로그 `deadlock detected`, Oracle ORA-00060 트레이스(Deadlock graph, 대기 행 ROWID, TM 락 → 외래키 인덱스 확인). 항목을 누르면 원문 줄로 이동

**DDL 검토**

회사·팀 규칙 파일(YAML)을 설정 > DDL 검토에서 지정하면 SQL 문서의 CREATE TABLE / ALTER TABLE / CREATE INDEX / COMMENT ON / DROP·TRUNCATE를 검토해 밑줄과 오른쪽 검토 패널(`⇧⌘M` 또는 상태 표시줄 클릭 — 문장별로 묶은 결과, 심각도 필터, 클릭하면 해당 위치로 이동, Markdown 표로 복사)로 표시. 다음·이전 문제 `F8`/`⇧F8`. MySQL·PostgreSQL·Oracle (상태 표시줄 SQL 방언 기준). 규칙은 선언형 — 이름 정규식·길이, 코멘트·PK 필수, PK 타입·자동 증가, 필수 컬럼, 엔진·문자셋·콜레이션·테이블스페이스, 금지 타입·길이 제한, NOT NULL/DEFAULT, 인덱스 이름·컬럼 수·중복 인덱스, CONCURRENTLY/ONLINE, 금지 구문, ALTER의 ALGORITHM/LOCK·AFTER·NOT NULL 추가, 예약어(DB별 내장 목록), ON UPDATE 금지, 접미사↔타입(`_yn`·`_at`…), 코멘트 형식(PII 표기 등), NULL 명시, 제약·오브젝트 이름(`idx_{table}_01`처럼 테이블명 자리표시자, PK·FK·CHECK·VIEW·PROCEDURE·SEQUENCE…) 등 44개 검사. 규칙마다 심각도·문구·번호·적용 DB·테이블/컬럼 정규식 필터·대소문자 무시·생략 허용(allowMissing). MySQL `DELIMITER` 스크립트 지원. 규칙은 앱에 없음 — "템플릿 만들기"로 모든 검사가 주석으로 정리된 빈 파일 생성. 규칙 파일을 저장하거나 창으로 돌아오면 다시 적용

**온라인 DDL 영향 · 롤백**

DDL 검토 패널에 ALTER / CREATE INDEX의 예상 실행 방식(MySQL INSTANT·INPLACE·재구성·COPY, PostgreSQL 재작성·락, Oracle ONLINE)과 쓰기 차단 주의를 표시(규칙 파일 없이도, 끌 수 있음). 우클릭 → 롤백 스크립트 만들기 — 작업 DDL을 역순으로 되돌리는 SQL을 새 탭에, MODIFY·DROP은 폴더 DDL의 변경 전 정의 사용, 모르는 부분은 확인 필요로 표시

### SQL

**SQL**

하이라이팅, 방언 선택(MySQL / PostgreSQL / Oracle / Standard, 상태바), **SQL 정렬** `⇧⌥F` — 기본은 왼쪽 정렬(SELECT 다음 줄에 컬럼, AND/OR 들여쓰기), 상태바 방언 메뉴에서 River(키워드 오른쪽 정렬, 비교 연산자 정렬)로 전환, 뒤쉼표, `AS` 별칭 세로 정렬, 서브쿼리·CASE 정렬, DDL 정렬(CREATE TABLE 컬럼/타입, ALTER TABLE 동작별 한 줄·컬럼/타입 정렬, CREATE VIEW … AS SELECT, CREATE INDEX·DROP·COMMENT ON 공백 정리), 대소문자는 입력 그대로 유지, 선택 영역만 정렬 가능. **스키마 자동완성** — 폴더 안 `.sql`의 CREATE TABLE/VIEW, ALTER TABLE ADD, COMMENT ON을 읽어 테이블·컬럼(타입, 코멘트)을 제안, 별칭(`o.`)도 인식. 프로시저·트리거·DELIMITER가 있는 문서는 전체 정렬하지 않음(선택 정렬만)

**SQL 문법 검사**

쓰는 동안 틀린 부분을 박스로 표시 — 빨강(오류): 닫히지 않은 괄호·따옴표·주석, 키워드 오타(SELCET·FORM·GRUOP BY…), 남는 쉼표, 빈 조건 / 노랑(주의): WHERE 없는 UPDATE·DELETE, ON 없는 JOIN, = NULL, ; 없이 이어진 문장. 어느 방언에서나 틀린 것만 잡음, 설정 → SQL에서 끌 수 있음

**SQL 탐색**

테이블·컬럼에 마우스를 올리면 타입·코멘트 표시, `⌘클릭`/`F12`로 DDL 정의 위치로 이동(별칭 `o.member_id`도 인식), 현재 문장 선택 `⇧⌘A`, 붙여 넣은 값 목록 → `IN (…)` 목록 변환(숫자는 그대로, 문자열은 따옴표, 중복 제거)

### MongoDB · Shell

**MongoDB (.js)**

mongosh 스크립트 — 구문 강조·구문 오류 표시(`use`/`show` 명령 허용), 자동완성(`db.` 뒤 문서에 나온 컬렉션·db 메서드, 컬렉션·커서 메서드, `rs.`/`sh.` 관리 명령, `$` 조회·수정 연산자와 집계 스테이지·식 — `aggregate([…])` 안에서는 스테이지 우선), 호버 설명, 개요(`use`, `db.컬렉션.메서드`, 함수·변수), 정렬 `⇧⌥F`(js-beautify + 100자 넘는 줄은 괄호 단위로 나눠 파이프라인을 스테이지별 한 줄로)

**로그 → mongosh**

우클릭/보기 메뉴 "mongosh 쿼리로 변환" — DocumentDB 프로파일러·감사 로그, MongoDB 슬로우 로그(`attr.command`), currentOp에 남는 명령 문서(`{"find":…,"filter":…,"$db":…,"lsid":…}`)를 `use db` + `db.컬렉션.find(…)` 형태로 새 탭에 변환. find·aggregate·count·distinct·insert·update·delete·findAndModify·createIndexes·explain 지원, 세션 필드(lsid·$clusterTime 등) 제거, Extended JSON(`$oid`·`$date`·`$numberLong`·`$binary` UUID …)을 셸 문법으로, 소요 시간·planSummary·검사 수는 주석으로. 너무 커서 `{"$truncated":"…"}` 문자열로 잘려 남은 명령도 복원하며, 잘린 자리는 `__TRUNCATED__`로 표시해 그대로 실행하면 오류가 나게 함. 한 줄에 하나씩 여러 건, 선택 영역만도 가능

**Shell (.sh)**

구문 강조, 주석 토글, 개요(함수 목록 + 바로 위 주석)

### Markdown · JSON · YAML

**Markdown**

하이라이팅(코드 블록 안의 sql/json/yaml 포함), 옆 미리보기 `⇧⌘V`

**JSON / YAML**

하이라이팅, 실시간 문법 검사, 정렬, 커서 위치 경로(`$.replicas[0].host`) 상태바 표시·클릭 복사, JSON↔YAML 변환(새 탭), 키 이름순 정렬, JSON 한 줄 압축

### 편집기

**탐색기**

폴더 트리(지연 로딩), 새 파일/폴더, 이름 바꾸기(F2), 휴지통으로 이동(`⌘⌫` / `Delete`, 복원 가능), 경로 복사, Finder/탐색기에서 보기, "지원 형식만 표시" 필터, 키보드 이동, 파일 감시로 자동 갱신

**폴더 검색**

`⇧⌘F` 폴더 전체 찾기/바꾸기 — 대소문자·단어 단위·정규식(RE2, 바꾸기에서 `${1}`), 포함/제외 필터(`*.sql`, `db/`), 저장 안 한 편집 내용도 검색, 결과 클릭 시 해당 위치 선택, 파일별/전체 바꾸기

**탭**

변경 표시(●), 가운데 클릭으로 닫기, 우클릭 메뉴(다른 탭 닫기 등), 드래그로 순서 변경

**분할**

`⌘\` / `Ctrl+\`로 오른쪽 분할(최대 4개), 탭을 편집 영역 오른쪽 끝으로 끌면 분할, 다른 그룹 탭바로 끌어 이동. 같은 파일을 여러 그룹에서 열면 편집 내용이 실시간 동기화

**개요**

사이드바 개요 `⌥⌘O` — SQL 문장 목록(바로 위 주석을 설명으로 표시), Markdown 제목, JSON/YAML 키 트리. 클릭하면 이동, 커서 위치 항목 강조, 필터

**비교**

저장된 버전과 비교, 다른 탭과 비교(분할 중이면 옆 그룹 문서와 바로 비교) — 나란히 보기, 변경 없는 구간 접기, `F7`/`⇧F7`로 변경 위치 이동

**편집**

한글 우클릭 메뉴(실행 취소, 잘라내기/복사/붙여넣기, 주석 토글, 대/소문자 변환, 정렬, 찾기/바꾸기, 줄로 이동, 폴더에서 찾기, 분할), 찾기 패널·메뉴 막대 한글화

### 파일 · 설정 · 업데이트

**파일 처리**

원자적 저장(임시 파일 → rename), 줄바꿈(LF/CRLF)·UTF-8 BOM 유지 및 전환, 외부 변경 감지(파일 감시 + 창 포커스 시 확인, 저장 안 한 파일은 충돌 알림), 바이너리·20MB 초과 파일 차단, EUC-KR(CP949)·UTF-16 파일을 열고 같은 인코딩으로 저장(상태 표시줄에 인코딩 표시, 누르면 UTF-8로 바꿔 저장, 표현할 수 없는 문자는 저장 전에 알림)

**열 수 없는 파일**

이미지·압축·실행 파일 같은 바이너리와 20MB 넘는 파일은 탐색기·빠른 열기에 흐리게(⊘) 표시하고, 누르면 이유와 "Finder에서 보기"를 안내

**경량화**

대용량 모드(3MB 초과 파일은 하이라이트·검사 없이 열기), YAML·비교·Markdown 미리보기 라이브러리는 처음 쓸 때만 로드, 시작 화면에 시작 시간 표시

**설정**

`⌘,` / `Ctrl+,` (파일 메뉴 → 설정…) — 편집기(테마 다크/라이트, 글꼴·크기·들여쓰기·줄바꿈·공백 문자 표시), SQL(방언·정렬 스타일·자동완성 키워드 대소문자), 파일(자동 저장 1초 후/포커스 이동 시, 저장 시 줄 끝 공백 제거·마지막 줄바꿈, 외부 변경 감지, 대용량 기준), 단축키(명령별로 키 조합을 눌러 지정·해제, 겹치는 명령은 자동 해제, 편집기 기본 키와 겹치면 경고, 메뉴·우클릭 메뉴 표시도 함께 바뀜), 정보(버전·시작 시간·설정 위치·초기화). 바꾸는 즉시 적용·저장

**업데이트**

새 버전 알림(시작할 때, 몇 시간에 한 번 · 끌 수 있음) → **지금 업데이트**로 내려받아 체크섬 확인 후 설치 → **다시 시작**. 업데이트 후 첫 실행에 릴리스 노트 팝업. 파일 메뉴 → 업데이트 확인…, 설정 → 정보 (macOS·Windows)

**기타**

빠른 열기 `⌘P`, 세션 복원(폴더·탭·분할·설정), 폴더/파일 드래그 앤 드롭으로 열기, 저장 안 한 파일이 있으면 종료 전 확인, 글꼴 확대/축소, macOS Dock 아이콘에 끌어다 놓기·Finder "다음으로 열기" 지원

## 단축키

아래는 기본값이며 설정 → **단축키**에서 바꿀 수 있습니다.

| 동작 | macOS | Windows |
| --- | --- | --- |
| 새 파일 | `⌘N` | `Ctrl+N` |
| 파일 열기 / 폴더 열기 | `⌘O` / `⇧⌘O` | `Ctrl+O` / `Ctrl+Shift+O` |
| 저장 / 다른 이름으로 / 모두 저장 | `⌘S` / `⇧⌘S` / `⌥⌘S` | `Ctrl+S` / `Ctrl+Shift+S` / `Ctrl+Alt+S` |
| 탭 닫기 | `⌘W` | `Ctrl+W` |
| 다음/이전 탭 | `⌃Tab` / `⌃⇧Tab` | `Ctrl+Tab` / `Ctrl+Shift+Tab` |
| 빠른 열기 | `⌘P` | `Ctrl+P` |
| 설정 | `⌘,` | `Ctrl+,` |
| 폴더에서 찾기 / 탐색기 | `⇧⌘F` / `⇧⌘E` | `Ctrl+Shift+F` / `Ctrl+Shift+E` |
| 오른쪽으로 분할 / 다음 그룹 / N번째 그룹 | `⌘\` / `⌘K` / `⌘1~4` | `Ctrl+\` / `Ctrl+K` / `Ctrl+1~4` |
| 사이드바 토글 | `⌘B` | `Ctrl+B` |
| 정렬(SQL/JSON/YAML, 선택 시 선택 영역만) | `⇧⌥F` | `Shift+Alt+F` |
| 주석 토글 | `⌘/` | `Ctrl+/` |
| Markdown 미리보기 | `⇧⌘V` | `Ctrl+Shift+V` |
| 찾기·바꾸기 패널 / 다음 찾기 | `⌘F` / `⌘G` | `Ctrl+F` / `Ctrl+G` |
| 줄로 이동 / 같은 단어 다중 선택 | `⌥⌘G` / `⌘D` | `Ctrl+Alt+G` / `Ctrl+D` |
| 확대 / 축소 / 기본 | `⌘=` / `⌘-` / `⌘0` | `Ctrl+=` / `Ctrl+-` / `Ctrl+0` |
| SQL 정의로 이동 | `F12` / `⌘클릭` | `F12` / `Ctrl+클릭` |
| 현재 SQL 문장 선택 | `⇧⌘A` | `Ctrl+Shift+A` |
| 개요 | `⌥⌘O` | `Ctrl+Alt+O` |
| DDL 검토 패널 / 다음 문제 | `⇧⌘M` / `F8` | `Ctrl+Shift+M` / `F8` |
| 실행계획 / 데드락 패널 | `⌥⌘E` | `Ctrl+Alt+E` |
| 비교 화면에서 다음/이전 변경 | `F7` / `⇧F7` | `F7` / `Shift+F7` |

## 개발

필요한 것: Go 1.25+ (`go.mod` 기준), Node.js 18+ (테스트는 22.6+), Wails CLI v2

```bash
go install github.com/wailsapp/wails/v2/cmd/wails@v2.10.2
wails doctor            # 의존성 확인 (macOS는 Xcode Command Line Tools 필요)

cd argusCode
go mod tidy             # go.sum 생성
wails dev               # 핫 리로드 개발 모드
```

UI만 빠르게 확인하려면 브라우저에서도 실행할 수 있습니다. Wails 바인딩이 없으면 메모리 안의 데모 파일 시스템(`/demo`)을 씁니다.

```bash
cd frontend && npm install && npm run dev   # http://localhost:5173
```

테스트:

```bash
go test ./internal/...          # Go: 파일·검색·감시·DDL 파서
cd frontend && npm test         # SQL 포매터 (Node 22.6+)
```

SQL 정렬 예시 (기본: 왼쪽 정렬 / 상태바에서 River로 전환 가능):

```sql
Select
  Max(Rev)
From Revinfo
Where Revtstmp < Unix_Timestamp(Date_Format(Now(), '%Y-%M-01')) * 1000
  and a < b
```

```sql
-- River
SELECT o.member_id,
       COUNT(*)      AS cnt
  FROM orders o
 WHERE o.created_at >= '2026-10-01'
   AND m.grade       = 'VIP'
```

```sql
-- ALTER TABLE: 동작마다 한 줄, ADD/MODIFY 컬럼 이름·타입 정렬
ALTER TABLE orders
    ADD COLUMN    coupon_id    BIGINT UNSIGNED NULL COMMENT '쿠폰' AFTER member_id,
    MODIFY COLUMN memo         VARCHAR(500)    NOT NULL DEFAULT '',
    ADD INDEX idx_orders_coupon (coupon_id),
    ALGORITHM=INPLACE,
    LOCK=NONE;
```

## 빌드와 배포

```bash
# macOS (Apple Silicon + Intel 유니버설)
wails build -platform darwin/universal -clean
# → build/bin/ArgusCode.app

# Windows (Windows에서, 또는 macOS에서 크로스 컴파일)
wails build -platform windows/amd64 -clean
# → build/bin/ArgusCode.exe  (Windows 10/11에 기본 포함된 WebView2 사용)
```

### GitHub Actions 자동 빌드

`.github/workflows/build.yml`이 `main` 푸시·PR마다 테스트 후 macOS(universal)·Windows(amd64)를 빌드해 워크플로 아티팩트로 올립니다. `v0.4.0`처럼 `v`로 시작하는 태그를 푸시하면 GitHub Release에 두 파일이 첨부됩니다.

```bash
git tag v0.4.0 && git push origin v0.4.0
```

서명하지 않은 macOS 앱이라 처음 실행 시 차단되면: `xattr -dr com.apple.quarantine /Applications/ArgusCode.app`

### 릴리스 노트

`release-notes/<태그>.md`(예: `release-notes/v0.9.2.md`)를 커밋한 뒤 태그를 올리면 CI가 그 내용을 GitHub Release 본문으로 씁니다. 앱은 업데이트 후 처음 실행할 때 이 내용을 팝업으로 보여줍니다. CI는 배포 파일마다 `.sha256`도 올려, 앱이 내려받은 파일을 확인합니다.

### macOS 서명 (폴더 접근 허용 기억)

CI가 앱 번들 전체에 서명합니다. 서명이 없으면 macOS가 폴더 접근 허용(데스크탑·문서·다운로드)을 기억하지 못해 실행할 때마다 다시 묻습니다.

- 기본: ad-hoc 서명 — 같은 버전에서는 허용을 기억하지만, 새 버전을 설치하면 한 번 다시 묻습니다.
- 인증서 서명: 저장소 Secrets에 `MACOS_CERT_P12`(base64로 인코딩한 .p12)와 `MACOS_CERT_PASSWORD`를 넣으면 그 인증서로 서명해, 업데이트 후에도 허용이 유지됩니다. Apple 개발자 계정이 없으면 자체 서명 인증서로 충분합니다.
  1. 키체인 접근 → 인증서 지원 → **인증서 생성…** — 이름 `ArgusCode Signing`, 신원 유형 **자체 서명 루트**, 인증서 유형 **코드 서명**, **기본값 무시**를 켜고 유효 기간을 길게(예: 3650일)
  2. 만든 인증서를 개인 키와 함께 .p12로 내보내기
  3. `base64 -i ArgusCode.p12 | pbcopy`로 복사한 뒤 GitHub 저장소 Settings → Secrets and variables → Actions → **New repository secret**에 `MACOS_CERT_P12`로 붙여 넣고, 내보낼 때 정한 암호를 `MACOS_CERT_PASSWORD`로 추가

  인증서가 바뀌면 macOS는 다른 앱으로 보고 한 번 다시 묻습니다. 공증(Gatekeeper 경고 제거)은 Apple 개발자 계정이 필요합니다.

## 구조

<details>
<summary>파일별 역할 펼치기</summary>

```
main.go                   Wails 앱 설정, 네이티브 메뉴(단축키 → 프론트엔드 "cmd" 이벤트)
app.go                    프론트엔드에 바인딩되는 API (대화상자, 파일 시스템, 세션, 종료 확인)
reveal.go                 Finder / 탐색기에서 보기
internal/workspace/       파일 시스템 로직 (Wails 의존 없음, 단위 테스트 포함)
  fs.go                   목록, 읽기(EOL/BOM 감지), 원자적 쓰기, 생성, 이름 바꾸기
  search.go               폴더 검색(병렬, 취소 가능), 바꾸기 (열 위치는 UTF-16 기준)
  state.go                세션 파일 (~/Library/Application Support/ArgusCode, %AppData%\ArgusCode)
internal/sqlschema/       DDL 파서 (CREATE TABLE/VIEW, ALTER ADD, COMMENT ON) → 자동완성용 스키마
internal/watch/           fsnotify 기반 폴더 감시 (보이는 폴더만, 200ms 디바운스)
internal/platform/        휴지통 이동 (macOS NSFileManager, Windows SHFileOperation)
internal/update/          자동 업데이트 (GitHub Releases 확인 — REST API, 요청 한도 초과 시 releases.atom, 다운로드·체크섬, 앱 교체)
internal/keymap/          단축키 조합("mod+shift+m") → 메뉴 가속기, 메뉴 명령 기본 단축키
frontend/src/
  main.ts                 부트스트랩, 명령, 단축키 처리, 상태바, 세션
  keybindings.ts          명령 목록·기본 단축키·사용자 지정, 키 이벤트 → 조합, 표시 문자열
  workbench.ts            문서 · 탭 · 편집 그룹(분할), 저장/다시 읽기, 탭 드래그
  explorer.ts             폴더 트리
  quickopen.ts            빠른 열기
  search.ts               폴더 검색/바꾸기 뷰
  languages.ts            언어 감지, SQL 방언·스키마 자동완성, 문법 검사, 정렬
  sqltools.ts             SQL 호버·정의로 이동·문장 선택·IN 목록
  structure.ts / outline.ts  개요(구문 트리 기반)와 JSON/YAML 경로
  datatools.ts            JSON↔YAML 변환, 키 정렬, 압축 (yaml 지연 로딩)
  plan.ts / planview.ts   실행계획 파서(MySQL/PostgreSQL/Oracle/MongoDB, test/ 에 단위 테스트)와 패널 (지연 로딩)
  deadlock.ts / deadlockview.ts  데드락 기록 파서(MySQL/PostgreSQL/Oracle)와 패널 — 실행계획 패널에서 자동 인식
  jslang.ts / shlang.ts   JavaScript·셸 언어 (처음 열 때 지연 로딩)
  mongotools.ts           mongosh 자동완성·호버
  jswrap.ts               JS 정렬 후 긴 줄을 괄호 단위로 나누기 (test/ 에 단위 테스트)
  diff.ts                 비교 화면 (@codemirror/merge 지연 로딩)
  editormenu.ts           한글 우클릭 메뉴
  ddlparse.ts / ddlrules.ts  DDL 해석(MySQL/PG/Oracle)과 규칙 검사 엔진 (test/ 에 단위 테스트)
  reserved.ts             DB별 예약어 목록 (name.reserved 검사)
  ddlimpact.ts            온라인 DDL 영향 예측 (MySQL·PostgreSQL·Oracle)
  rollback.ts             롤백 스크립트 생성
  ddlreview.ts            규칙 파일 로딩 + 편집기 진단 (규칙·온라인 DDL 영향, 지연 로딩)
  reviewpanel.ts          DDL 검토 결과 오른쪽 패널
  settings.ts             설정 화면 (즉시 적용, session.json에 저장)
  stubs/lang-html.ts      Markdown의 HTML 하이라이트 제거용 대체 모듈(번들 약 30% 감소)
  sqllint.ts              SQL 문법 검사 (토크나이저 기반, 오탐 최소화)
  sqlformat.ts            SQL 포매터 — 왼쪽 정렬 / River 두 스타일 (의존성 없음, test/ 에 단위 테스트)
  editor.ts               CodeMirror 기본 설정
  backend.ts              Wails 바인딩 래퍼 + 브라우저용 목(mock)
  ui.ts                   모달, 컨텍스트 메뉴, 토스트
```

</details>

### 설계 메모

- 편집 그룹마다 `EditorView`는 하나뿐이고, 탭을 바꿀 때 `EditorState`만 교체합니다. 탭이 많아도 DOM과 메모리 사용이 거의 늘지 않습니다.
- 같은 파일을 두 그룹에서 열면 탭마다 상태(커서, 실행 취소 기록)는 따로 두고 변경 내용만 서로 전달합니다.
- 단축키는 네이티브 메뉴 가속기와 웹뷰 keydown 양쪽에서 들어올 수 있어 150ms 안의 중복 실행은 무시합니다. 사용자가 단축키를 바꾸면 메뉴를 다시 만듭니다. Windows 메뉴는 단축키를 표시만 하고(winc는 메뉴를 다시 만들어도 이전 가속기를 지우지 않음) 키는 웹뷰가 처리하며, Linux는 Wails GTK가 메뉴 재생성을 지원하지 않아 메뉴 표시만 그대로 둡니다. macOS에서 복사/붙여넣기가 동작하려면 Edit 메뉴가 꼭 있어야 합니다(다른 OS에서는 역할 메뉴가 없어 macOS에서만 추가).
- 자동 저장 시 줄 끝 공백 제거는 커서가 있는 줄을 건너뜁니다(`select |` 입력 중 공백이 지워지지 않도록). Markdown은 줄 끝 공백 2칸이 줄바꿈이라 제거 대상에서 제외합니다.
- `marked`, `dompurify`는 처음 쓸 때 불러와서(지연 로딩) 시작 속도에 영향이 없습니다. SQL 포매터는 자체 구현이라 외부 라이브러리가 없습니다.
- 포매터는 공백만 바꾸고 토큰 순서는 절대 바꾸지 않으며(테스트로 확인), 두 번 정렬해도 결과가 같습니다.

## 로드맵 아이디어

- SQL: DB에 직접 접속해 스키마 가져오기(선택), 커서 위치 문장만 실행/정렬
- JSON Schema 검증

## 라이선스

[MIT](LICENSE)
