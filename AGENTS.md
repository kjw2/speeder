# Hacker.com Speeder — AGENTS.md

## 프로젝트 개요

`Hacker.com Speeder`는 [hackers.com](https://www.hackers.com) 사이트의 동영상 플레이어 재생 속도를 제어하는 **Chrome 확장 프로그램**입니다.

---

## 파일 구조

```
speeder/
├── manifest.json   # 확장 프로그램 메타데이터 및 설정 (Manifest V3)
├── content.js      # 핵심 로직 — 플레이어 탐지 및 속도 제어
└── AGENTS.md       # 이 파일
```

---

## 핵심 파일 설명

### `manifest.json`
- Manifest V3 기반
- `*://*.hackers.com/*` 도메인에 `content.js` 자동 주입
- `all_frames: true` — iframe 포함 모든 프레임에 적용

### `content.js`
플레이어를 찾아 속도 제어 기능을 초기화하는 컨텐츠 스크립트.

#### 플레이어 탐지 방식
- 500ms 간격으로 polling (최대 20회 = 10초)
- `window.player` (StarPlayer API) 우선 탐지
- 없으면 `document.querySelector('video')` 로 fallback

#### 속도 제어 방식
| 우선순위 | 방법 | 비고 |
|----------|------|------|
| 1순위 | `window.player.setPlaybackRate()` | StarPlayer 전용 API |
| 2순위 | `videoElement.playbackRate` | 표준 HTML5 Video API |

#### 키보드 단축키

| 키 | 동작 |
|----|------|
| `z` / `Z` / `ㅋ` | 1x ↔ 2x 속도 토글 |
| `Space` (짧게) | 재생 / 일시정지 |
| `Space` (1초 이상 유지) | 2x 속도로 전환 (뗄 때 원래 속도로 복원) |
| `NumpadAdd` (+) | 속도 +1.0x |
| `NumpadSubtract` (-) | 속도 -1.0x |

#### UI 버튼
화면 우측 상단에 고정 위치(`position: fixed`)로 4개 버튼 표시:
- `+1.0` / `+0.1` / `-0.1` / `-1.0`

#### 전체화면 대응
`fullscreenchange` 이벤트를 감지하여 버튼 컨테이너를 전체화면 요소 내부로 이동시킴.

#### 속도 인디케이터
속도 변경 시 좌측 상단에 반투명 오버레이로 현재 속도 표시 (1.5초 후 자동 페이드아웃).

---

## 개발 가이드

### 로컬 설치 (Chrome)
1. `chrome://extensions` 접속
2. **개발자 모드** 켜기
3. **압축해제된 확장 프로그램을 로드합니다** → `f:/dev/speeder` 폴더 선택

### 수정 후 반영
- `content.js` 또는 `manifest.json` 수정 후
- `chrome://extensions` 에서 확장 프로그램 **새로고침** (↻ 버튼)
- 대상 페이지 새로고침

### 속도 범위
- 최솟값: `0.1x`
- 최댓값: `16.0x`
- 단위: `0.1` 간격 (소수점 1자리 반올림)

---

## 주요 상태 변수

| 변수 | 타입 | 설명 |
|------|------|------|
| `isDoubleSpeed` | `boolean` | z키 2x 토글 상태 |
| `isSpaceHeld` | `boolean` | 스페이스바 누름 여부 |
| `isSpaceSpeedActive` | `boolean` | 스페이스 홀드로 2x 활성화 여부 |
| `speedBeforeSpaceHold` | `number` | 스페이스 홀드 전 저장된 속도 |
| `spaceHoldTimer` | `Timeout` | 1초 딜레이 타이머 참조 |

---

## 수정 시 주의사항

- 이벤트 리스너는 **캡처 단계** (`true` 옵션)를 사용하므로 사이트의 기본 단축키보다 우선 처리됨
- `Space` 키는 항상 `preventDefault` + `stopImmediatePropagation` 처리되므로, 사이트 자체 스페이스바 기능이 완전 차단됨
- `playerAPI`(StarPlayer) 존재 시 `videoElement` fallback 코드는 실행되지 않음
