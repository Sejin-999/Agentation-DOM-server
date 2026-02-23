import type { FastifyPluginAsync } from 'fastify';
import path from 'node:path';
import { env } from '../config/env.js';

function createDashboardHtml() {
  const defaultEndpointKey = env.DEFAULT_ENDPOINT_KEY;
  const defaultSecret = env.DEFAULT_ENDPOINT_SECRET;
  const projectDir = process.cwd();
  const defaultCodexDir = path.resolve(projectDir, '../agentation-chrome-extentions');

  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Agentation DOM 서버 콘솔</title>
  <style>
    :root {
      --bg: #0b1020;
      --bg-soft: #121a33;
      --panel: #0f1730;
      --line: rgba(148, 163, 184, 0.24);
      --text: #dbe7ff;
      --muted: #9fb4d9;
      --brand: #3b82f6;
      --brand-soft: rgba(59, 130, 246, 0.2);
      --ok: #22c55e;
      --warn: #f59e0b;
      --bad: #ef4444;
      --radius: 14px;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Space Grotesk", "Segoe UI", "Noto Sans KR", sans-serif;
      color: var(--text);
      background:
        radial-gradient(900px 360px at 100% -10%, rgba(59,130,246,0.22), transparent 65%),
        radial-gradient(800px 320px at -10% 120%, rgba(34,197,94,0.16), transparent 60%),
        var(--bg);
      min-height: 100vh;
    }
    .wrap {
      max-width: 1080px;
      margin: 0 auto;
      padding: 28px 18px 40px;
    }
    .hero {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 14px;
      margin-bottom: 18px;
    }
    .title {
      margin: 0;
      font-size: 26px;
      letter-spacing: 0.2px;
    }
    .desc {
      margin: 8px 0 0;
      color: var(--muted);
      font-size: 14px;
      line-height: 1.45;
    }
    .chip {
      border: 1px solid var(--line);
      background: var(--bg-soft);
      color: var(--muted);
      border-radius: 999px;
      padding: 8px 12px;
      font-size: 12px;
      white-space: nowrap;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 14px;
    }
    @media (min-width: 980px) {
      .grid { grid-template-columns: 1fr 1fr; }
      .span-2 { grid-column: span 2; }
    }
    .card {
      background: linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01));
      border: 1px solid var(--line);
      border-radius: var(--radius);
      padding: 14px;
    }
    .card h2 {
      margin: 0;
      font-size: 16px;
      letter-spacing: 0.2px;
    }
    .sub {
      margin: 8px 0 0;
      color: var(--muted);
      font-size: 12px;
      line-height: 1.45;
    }
    .row {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 8px;
      align-items: center;
      margin-top: 10px;
    }
    .stack { margin-top: 10px; display: grid; gap: 8px; }
    label {
      display: block;
      font-size: 12px;
      color: var(--muted);
      margin-bottom: 6px;
      letter-spacing: 0.1px;
    }
    input, textarea, select {
      width: 100%;
      border: 1px solid var(--line);
      background: #0a142d;
      color: var(--text);
      border-radius: 10px;
      padding: 10px 11px;
      font-size: 13px;
      outline: none;
    }
    textarea {
      min-height: 72px;
      resize: vertical;
      font-family: "JetBrains Mono", "D2Coding", "Menlo", monospace;
      line-height: 1.45;
    }
    input:focus, textarea:focus, select:focus {
      border-color: var(--brand);
      box-shadow: 0 0 0 3px var(--brand-soft);
    }
    .btn {
      border: 1px solid var(--line);
      background: #152246;
      color: var(--text);
      border-radius: 10px;
      height: 36px;
      padding: 0 12px;
      font-size: 12px;
      cursor: pointer;
      font-weight: 700;
    }
    .btn:hover { filter: brightness(1.1); }
    .btn.brand {
      border-color: rgba(59,130,246,0.5);
      background: rgba(59,130,246,0.26);
    }
    .btn.good {
      border-color: rgba(34,197,94,0.5);
      background: rgba(34,197,94,0.22);
    }
    .inline {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      margin-right: 10px;
      margin-top: 8px;
      font-size: 13px;
      color: var(--muted);
    }
    .inline input { width: 14px; height: 14px; accent-color: var(--brand); }
    .status {
      margin-top: 12px;
      border-radius: 10px;
      border: 1px solid var(--line);
      background: #091327;
      padding: 10px;
      font-size: 12px;
      color: var(--muted);
      line-height: 1.45;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .status.ok { border-color: rgba(34,197,94,0.4); color: #86efac; }
    .status.bad { border-color: rgba(239,68,68,0.45); color: #fca5a5; }
    .events {
      margin-top: 10px;
      display: grid;
      gap: 8px;
      max-height: 420px;
      overflow: auto;
      padding-right: 2px;
    }
    .event {
      border: 1px solid var(--line);
      background: #0a142a;
      border-radius: 10px;
      padding: 10px;
    }
    .event-top {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      align-items: center;
      margin-bottom: 8px;
      font-size: 12px;
    }
    .event-meta { color: var(--muted); font-size: 11px; }
    pre {
      margin: 0;
      white-space: pre-wrap;
      word-break: break-word;
      border: 1px solid var(--line);
      border-radius: 10px;
      background: #071126;
      padding: 10px;
      font-size: 11px;
      color: #c4d8ff;
      font-family: "JetBrains Mono", "D2Coding", "Menlo", monospace;
      line-height: 1.45;
      max-height: 200px;
      overflow: auto;
    }
    .muted { color: var(--muted); }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hero">
      <div>
        <h1 class="title">Agentation DOM 서버 콘솔</h1>
        <p class="desc">웹훅 URL/헤더 복사, 터미널 포워더 생성, 브리지 명령 복사, 최근 이벤트 확인을 한 화면에서 처리합니다.</p>
      </div>
      <div class="chip" id="healthChip">상태 확인 중...</div>
    </div>

    <div class="grid">
      <section class="card">
        <h2>1) 확장 프로그램 Webhook 설정</h2>
        <p class="sub">크롬 확장 Webhook 카드에 아래 값을 그대로 넣으면 됩니다.</p>
        <div class="row">
          <input id="webhookUrl" readonly />
          <button class="btn" data-copy-target="webhookUrl">URL 복사</button>
        </div>
        <div class="row">
          <textarea id="webhookHeader" readonly></textarea>
          <button class="btn" data-copy-target="webhookHeader">헤더 복사</button>
        </div>
        <div class="status" id="setupStatus">대기 중</div>
      </section>

      <section class="card">
        <h2>2) 터미널 자동 브리지</h2>
        <p class="sub">버튼 한 번으로 터미널 포워더를 만들고, 아래 명령을 실행하면 자동 수신합니다.</p>
        <div class="stack">
          <div>
            <label>브리지 키</label>
            <input id="bridgeKey" value="bridge-local" />
          </div>
          <div>
            <label>브리지 모드</label>
            <select id="bridgeMode">
              <option value="tmux" selected>tmux (지정 pane 붙여넣기)</option>
              <option value="frontmost">frontmost (현재 포커스 창 붙여넣기)</option>
              <option value="clipboard">clipboard (클립보드 복사)</option>
              <option value="stdout">stdout (터미널 출력)</option>
            </select>
          </div>
          <div>
            <label>tmux 세션 이름</label>
            <input id="tmuxSession" value="agentation-codex" />
          </div>
          <div>
            <label>Codex 작업 폴더</label>
            <input id="codexDir" value="${defaultCodexDir}" />
          </div>
          <div>
            <label>tmux 대상 pane (tmux 모드일 때만)</label>
            <input id="tmuxTarget" placeholder="0.0" />
          </div>
          <div>
            <label>받을 포맷</label>
            <label class="inline"><input type="checkbox" id="fmtAi" checked /> AI</label>
            <label class="inline"><input type="checkbox" id="fmtDev" /> Developer</label>
            <label class="inline"><input type="checkbox" id="fmtShare" /> Share</label>
          </div>
          <div class="row">
            <button class="btn good" id="saveForwarderBtn">포워더 생성/업데이트</button>
            <button class="btn" id="refreshBtn">새로고침</button>
          </div>
          <div>
            <label>브리지 실행 명령</label>
            <textarea id="bridgeCommand" readonly></textarea>
          </div>
          <div class="row">
            <button class="btn brand" data-copy-target="bridgeCommand">명령 복사</button>
            <button class="btn" id="samplePostBtn">샘플 전송</button>
          </div>
        </div>
        <div class="status" id="bridgeStatus">대기 중</div>
      </section>

      <section class="card span-2">
        <h2>3) 최근 이벤트</h2>
        <p class="sub">최근 수신 payload를 확인합니다. (AI/Developer/Share 본문 포함)</p>
        <div class="events" id="events"></div>
      </section>
    </div>
  </div>

  <script>
    const state = {
      endpoint: null,
      endpointKey: ${JSON.stringify(defaultEndpointKey)},
      endpointSecret: ${JSON.stringify(defaultSecret)},
      projectDir: ${JSON.stringify(projectDir)}
    };

    const els = {
      healthChip: document.getElementById('healthChip'),
      setupStatus: document.getElementById('setupStatus'),
      bridgeStatus: document.getElementById('bridgeStatus'),
      webhookUrl: document.getElementById('webhookUrl'),
      webhookHeader: document.getElementById('webhookHeader'),
      bridgeCommand: document.getElementById('bridgeCommand'),
      bridgeKey: document.getElementById('bridgeKey'),
      bridgeMode: document.getElementById('bridgeMode'),
      tmuxSession: document.getElementById('tmuxSession'),
      codexDir: document.getElementById('codexDir'),
      tmuxTarget: document.getElementById('tmuxTarget'),
      fmtAi: document.getElementById('fmtAi'),
      fmtDev: document.getElementById('fmtDev'),
      fmtShare: document.getElementById('fmtShare'),
      events: document.getElementById('events'),
      saveForwarderBtn: document.getElementById('saveForwarderBtn'),
      refreshBtn: document.getElementById('refreshBtn'),
      samplePostBtn: document.getElementById('samplePostBtn')
    };

    function setStatus(el, text, tone) {
      el.className = 'status' + (tone ? ' ' + tone : '');
      el.textContent = text;
    }

    function copyText(text) {
      return navigator.clipboard.writeText(text);
    }

    async function api(path, options) {
      const res = await fetch(path, options);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((data && data.message) ? data.message : ('HTTP ' + res.status));
      }
      return data;
    }

    function currentFormats() {
      const formats = [];
      if (els.fmtAi.checked) formats.push('ai');
      if (els.fmtDev.checked) formats.push('json');
      if (els.fmtShare.checked) formats.push('plain');
      return formats;
    }

    const SHELL_SINGLE_QUOTE_ESCAPE = ${JSON.stringify(`'"'"'`)};
    function shQuote(value) {
      return "'" + String(value || '').split("'").join(SHELL_SINGLE_QUOTE_ESCAPE) + "'";
    }

    function renderBridgeCommand() {
      const mode = els.bridgeMode.value;
      const key = els.bridgeKey.value.trim() || 'bridge-local';
      const codexDir = (els.codexDir.value || '').trim() || state.projectDir;
      const tmuxSession = (els.tmuxSession.value || '').trim() || 'agentation-codex';
      const tmuxTarget = (els.tmuxTarget.value || '').trim() || '0.0';
      const formats = currentFormats();
      const formatsJson = JSON.stringify(formats.length ? formats : ['ai']);

      if (mode === 'tmux') {
        const bridgeCmd = [
          'cd ' + shQuote(state.projectDir),
          '&&',
          'DOM_SERVER_URL=' + shQuote(location.origin),
          'DOM_BRIDGE_KEY=' + shQuote(key),
          'DOM_BRIDGE_MODE=tmux',
          'DOM_BRIDGE_TMUX_TARGET=' + shQuote(tmuxTarget),
          'DOM_BRIDGE_AUTO_ENTER=true',
          'npm run bridge:dev'
        ].join(' ');

        const lines = [
          'command -v tmux >/dev/null || { echo "tmux가 설치되어 있지 않습니다. (brew install tmux)"; exit 1; }',
          'command -v jq >/dev/null || { echo "jq가 설치되어 있지 않습니다. (brew install jq)"; exit 1; }',
          'command -v curl >/dev/null || { echo "curl 명령을 찾을 수 없습니다."; exit 1; }',
          'SERVER_URL=' + shQuote(location.origin),
          'BRIDGE_KEY=' + shQuote(key),
          'FORMATS_JSON=' + shQuote(formatsJson),
          'SESSION=' + shQuote(tmuxSession),
          'CODEX_DIR=' + shQuote(codexDir),
          'BRIDGE_DIR=' + shQuote(state.projectDir),
          'BRIDGE_CMD=' + shQuote(bridgeCmd),
          'PANE_TARGET=' + shQuote(tmuxTarget),
          'ep_id=$(curl -sS "$SERVER_URL/v1/endpoints" | jq -r \\\'.items[0].id\\\')',
          'if [ -z "$ep_id" ] || [ "$ep_id" = "null" ]; then echo "endpoint 조회 실패"; exit 1; fi',
          'fw_id=$(curl -sS "$SERVER_URL/v1/forwarders" | jq -r --arg bridgeKey "$BRIDGE_KEY" \\\'.items[] | select(.type=="terminal" and .bridgeKey==$bridgeKey) | .id\\\' | head -n 1)',
          'if [ -n "$fw_id" ]; then',
          '  payload=$(jq -nc --argjson formats "$FORMATS_JSON" \\\'{enabled:true,formats:$formats}\\\')',
          '  curl -sS -X PATCH "$SERVER_URL/v1/forwarders/$fw_id?type=terminal" -H "content-type: application/json" --data "$payload" >/dev/null || { echo "forwarder 업데이트 실패"; exit 1; }',
          'else',
          '  payload=$(jq -nc --arg endpointId "$ep_id" --arg bridgeKey "$BRIDGE_KEY" --arg name "terminal-$BRIDGE_KEY" --argjson formats "$FORMATS_JSON" \\\'{endpointId:$endpointId,type:"terminal",name:$name,enabled:true,bridgeKey:$bridgeKey,formats:$formats}\\\')',
          '  curl -sS -X POST "$SERVER_URL/v1/forwarders" -H "content-type: application/json" --data "$payload" >/dev/null || { echo "forwarder 생성 실패"; exit 1; }',
          'fi',
          'if ! tmux has-session -t "$SESSION" 2>/dev/null; then',
          '  tmux new-session -d -s "$SESSION" -c "$CODEX_DIR"',
          '  tmux split-window -h -t "$SESSION:0.0" -c "$BRIDGE_DIR"',
          '  tmux send-keys -t "$SESSION:0.0" "codex" C-m',
          'fi',
          'pane_count=$(tmux list-panes -t "$SESSION:0" | wc -l | tr -d " ")',
          'if [ "$pane_count" -lt 2 ]; then',
          '  tmux split-window -h -t "$SESSION:0.0" -c "$BRIDGE_DIR"',
          'fi',
          'tmux send-keys -t "$SESSION:0.1" C-c',
          'tmux send-keys -t "$SESSION:0.1" "$BRIDGE_CMD" C-m',
          'tmux select-pane -t "$SESSION:$PANE_TARGET"',
          'if [ -n "$TMUX" ]; then tmux switch-client -t "$SESSION"; else tmux attach -t "$SESSION"; fi'
        ];
        els.bridgeCommand.value = lines.join('\\n');
        return;
      }

      const parts = [
        'cd ' + shQuote(state.projectDir),
        '&&',
        'DOM_SERVER_URL=' + shQuote(location.origin),
        'DOM_BRIDGE_KEY=' + shQuote(key),
        'DOM_BRIDGE_MODE=' + shQuote(mode),
        'DOM_BRIDGE_AUTO_ENTER=true'
      ];
      if (mode === 'tmux') {
        const target = els.tmuxTarget.value.trim() || '0.0';
        parts.push('DOM_BRIDGE_TMUX_TARGET=' + shQuote(target));
      }
      parts.push('npm run bridge:dev');
      els.bridgeCommand.value = parts.join(' ');
    }

    async function loadHealth() {
      try {
        await api('/healthz');
        els.healthChip.textContent = '상태: 정상';
      } catch (err) {
        els.healthChip.textContent = '상태: 오류';
      }
    }

    async function loadEndpoint() {
      const data = await api('/v1/endpoints');
      const endpoint = (data.items || []).find((item) => item.key === state.endpointKey) || (data.items || [])[0];
      if (!endpoint) throw new Error('엔드포인트를 찾을 수 없습니다');
      state.endpoint = endpoint;
      state.endpointKey = endpoint.key;

      els.webhookUrl.value = location.origin + '/v1/inbound/' + endpoint.key;
      els.webhookHeader.value = 'x-webhook-secret: ' + (endpoint.secret || state.endpointSecret || '');
      setStatus(els.setupStatus, '기본 endpoint 로드 완료: ' + endpoint.name + ' (' + endpoint.key + ')', 'ok');
    }

    async function saveTerminalForwarder() {
      if (!state.endpoint) throw new Error('엔드포인트를 먼저 불러오세요');
      const bridgeKey = els.bridgeKey.value.trim();
      if (!bridgeKey) throw new Error('브리지 키를 입력하세요');
      const formats = currentFormats();
      if (!formats.length) throw new Error('최소 1개 포맷을 선택하세요');

      const found = await api('/v1/forwarders?endpointId=' + encodeURIComponent(state.endpoint.id));
      const existing = (found.items || []).find((item) => item.type === 'terminal' && item.bridgeKey === bridgeKey);
      if (existing) {
        await api('/v1/forwarders/' + existing.id + '?type=terminal', {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            enabled: true,
            formats
          })
        });
        setStatus(els.bridgeStatus, '터미널 포워더 업데이트 완료: ' + existing.name, 'ok');
      } else {
        const created = await api('/v1/forwarders', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            endpointId: state.endpoint.id,
            type: 'terminal',
            name: 'terminal-' + bridgeKey,
            enabled: true,
            bridgeKey,
            formats
          })
        });
        setStatus(els.bridgeStatus, '터미널 포워더 생성 완료: ' + created.forwarder.name, 'ok');
      }
    }

    async function sendSample() {
      const res = await fetch('/v1/inbound/' + encodeURIComponent(state.endpointKey), {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-webhook-secret': state.endpointSecret
        },
        body: JSON.stringify({
          event: 'agentation.export',
          triggeredFormat: 'plain',
          exports: {
            AI: '# Sample\\nGenerated from dashboard',
            Developer: JSON.stringify({ source: 'dashboard', ok: true }, null, 2),
            Share: 'Sample share payload'
          },
          meta: {
            url: location.href,
            selectionCount: 1,
            locale: 'en',
            sentAt: new Date().toISOString()
          }
        })
      });
      if (!res.ok) throw new Error('샘플 전송 실패: HTTP ' + res.status);
      setStatus(els.bridgeStatus, '샘플 전송 성공', 'ok');
    }

    function renderEvents(items) {
      if (!items.length) {
        els.events.innerHTML = '<div class="event"><div class="muted">아직 수신 이벤트가 없습니다.</div></div>';
        return;
      }
      els.events.innerHTML = items.map((item) => {
        const payload = item.payload || {};
        const meta = payload.meta || {};
        const exportsData = payload.exports || {};
        const ai = exportsData.ai || exportsData.AI || '';
        const dev = exportsData.json || exportsData.Developer || '';
        const share = exportsData.plain || exportsData.Share || '';
        return '<div class="event">'
          + '<div class="event-top"><strong>' + (payload.event || '알 수 없음') + '</strong><span class="event-meta">' + (item.receivedAt || '') + '</span></div>'
          + '<div class="event-meta">포맷=' + (payload.triggeredFormat || '-') + ' · URL=' + (meta.url || '-') + '</div>'
          + '<div style="height:8px"></div>'
          + '<label>AI</label><pre>' + escapeHtml(ai) + '</pre>'
          + '<div style="height:8px"></div>'
          + '<label>Developer</label><pre>' + escapeHtml(dev) + '</pre>'
          + '<div style="height:8px"></div>'
          + '<label>Share</label><pre>' + escapeHtml(share) + '</pre>'
          + '</div>';
      }).join('');
    }

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    async function loadEvents() {
      try {
        const data = await api('/v1/events?limit=12');
        renderEvents(data.items || []);
      } catch (err) {
        els.events.innerHTML = '<div class="event"><div class="muted">이벤트 조회 실패: ' + escapeHtml(err.message) + '</div></div>';
      }
    }

    document.querySelectorAll('[data-copy-target]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const targetId = btn.getAttribute('data-copy-target');
        const target = document.getElementById(targetId);
        if (!target) return;
        try {
          await copyText(target.value || '');
          btn.textContent = '복사됨';
          setTimeout(() => { btn.textContent = btn.getAttribute('data-copy-target') === 'bridgeCommand' ? '명령 복사' : (targetId === 'webhookUrl' ? 'URL 복사' : '헤더 복사'); }, 900);
        } catch {
          setStatus(els.bridgeStatus, '클립보드 복사 실패', 'bad');
        }
      });
    });

    els.bridgeMode.addEventListener('change', renderBridgeCommand);
    els.bridgeKey.addEventListener('input', renderBridgeCommand);
    els.tmuxSession.addEventListener('input', renderBridgeCommand);
    els.codexDir.addEventListener('input', renderBridgeCommand);
    els.tmuxTarget.addEventListener('input', renderBridgeCommand);
    els.fmtAi.addEventListener('change', renderBridgeCommand);
    els.fmtDev.addEventListener('change', renderBridgeCommand);
    els.fmtShare.addEventListener('change', renderBridgeCommand);

    els.saveForwarderBtn.addEventListener('click', async () => {
      try {
        await saveTerminalForwarder();
        await loadEvents();
      } catch (err) {
        setStatus(els.bridgeStatus, err.message || 'forwarder 저장 실패', 'bad');
      }
    });

    els.refreshBtn.addEventListener('click', async () => {
      try {
        await loadEndpoint();
        await loadEvents();
        renderBridgeCommand();
      } catch (err) {
        setStatus(els.setupStatus, err.message || '새로고침 실패', 'bad');
      }
    });

    els.samplePostBtn.addEventListener('click', async () => {
      try {
        await sendSample();
        await loadEvents();
      } catch (err) {
        setStatus(els.bridgeStatus, err.message || '샘플 전송 실패', 'bad');
      }
    });

    (async () => {
      await loadHealth();
      try {
        await loadEndpoint();
      } catch (err) {
        setStatus(els.setupStatus, err.message || '엔드포인트 로드 실패', 'bad');
      }
      renderBridgeCommand();
      await loadEvents();
      setInterval(loadEvents, 4000);
    })();
  </script>
</body>
</html>`;
}

export const uiRoutes: FastifyPluginAsync = async (app) => {
  app.get('/favicon.ico', async (_request, reply) => {
    return reply.code(204).send();
  });

  app.get('/', async (_request, reply) => {
    return reply
      .code(200)
      .type('text/html; charset=utf-8')
      .send(createDashboardHtml());
  });
};
