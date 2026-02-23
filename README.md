# Agentation DOM Server

Agentation Chrome Extension에서 전송하는 webhook payload를 수신하고,
원하는 대상으로 다시 전달(webhook)하거나 터미널 브리지로 넘기는 서버 스캐폴딩입니다.

## 핵심 기능 (MVP)

- `POST /v1/inbound/:endpointKey` 수신
- endpoint secret 검증 (`x-webhook-secret`)
- 이벤트/전달이력 메모리 저장
- Forwarder 타입 2종
  - `webhook`: 외부 URL POST
  - `terminal`: bridge pull queue 적재
- bridge client (`src/bridge-client.ts`)로 CLI 자동 전달

## Quick Start

```bash
cp .env.example .env
npm install
npm run dev
```

서버 기본 주소: `http://127.0.0.1:4180`

웹 콘솔:

- `http://127.0.0.1:4180/`
- 확장 Webhook 설정값 복사, terminal forwarder 생성/업데이트, bridge 명령 복사, 최근 이벤트 확인 가능

로그 가독성 설정:

- `LOG_PRETTY=true`: 사람이 읽기 쉬운 pretty 로그 출력
- `INBOUND_LOG_DETAIL=summary`: inbound payload 요약만 출력 (기본)
- `INBOUND_LOG_DETAIL=full`: inbound payload 원문 전체 출력

## 기본 엔드포인트

서버 시작 시 `.env` 기준으로 기본 endpoint 1개가 생성됩니다.

- key: `DEFAULT_ENDPOINT_KEY` (기본 `local-dev`)
- secret: `DEFAULT_ENDPOINT_SECRET` (기본 `local-secret`)

확장에서 웹훅 URL은 아래처럼 설정:

```txt
http://127.0.0.1:4180/v1/inbound/local-dev
```

헤더 예시:

```txt
x-webhook-secret: local-secret
```

## 브리지 클라이언트

터미널로 자동 붙여넣기/복사를 위해 별도 프로세스를 실행합니다.

```bash
DOM_SERVER_URL=http://127.0.0.1:4180 \
DOM_BRIDGE_KEY=bridge-local \
DOM_BRIDGE_MODE=stdout \
npm run bridge:dev
```

`DOM_BRIDGE_MODE`:
- `stdout`: 콘솔에 출력
- `clipboard`: macOS `pbcopy`
- `frontmost`: 전면 앱(현재 포커스 창)에 Cmd+V 자동 붙여넣기 (접근성 권한 필요)
- `tmux`: 지정 pane로 붙여넣기 (`DOM_BRIDGE_TMUX_TARGET` 필요)

기본값:
- `DOM_BRIDGE_AUTO_ENTER=true` (붙여넣기 후 Enter 자동 입력)

## 관리 API

`ADMIN_TOKEN`을 설정하면 아래 API는 `x-admin-token` 검증이 필요합니다.

- `GET/POST/PATCH /v1/endpoints`
- `GET/POST/PATCH /v1/forwarders`
- `GET /v1/events`
- `GET /v1/events/:eventId`

## 참고

현재 스캐폴딩은 메모리 저장소 기반입니다.
프로덕션에서는 PostgreSQL + Prisma, Queue(Redis/BullMQ)로 교체하세요.
