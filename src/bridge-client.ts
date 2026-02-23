import dotenv from 'dotenv';
import { spawnSync } from 'node:child_process';

dotenv.config();

type BridgeMode = 'stdout' | 'clipboard' | 'tmux';
type ExtendedBridgeMode = BridgeMode | 'frontmost';

type PulledJob = {
  id: string;
  bridgeKey: string;
  endpointId: string;
  eventId: string;
  format: 'ai' | 'json' | 'plain';
  content: string;
  createdAt: string;
};

const serverUrl = (process.env.DOM_SERVER_URL || 'http://127.0.0.1:4180').replace(/\/$/, '');
const bridgeKey = (process.env.DOM_BRIDGE_KEY || '').trim();
const bridgeMode = ((process.env.DOM_BRIDGE_MODE || 'stdout').trim().toLowerCase() as ExtendedBridgeMode);
const pollMs = Number(process.env.DOM_BRIDGE_POLL_MS || 1500);
const tmuxTarget = (process.env.DOM_BRIDGE_TMUX_TARGET || '').trim();
const autoEnter = String(process.env.DOM_BRIDGE_AUTO_ENTER || 'true').toLowerCase() === 'true';
const pasteDelayMs = Number(process.env.DOM_BRIDGE_PASTE_DELAY_MS || 90);

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function validateConfig() {
  if (!bridgeKey) {
    throw new Error('DOM_BRIDGE_KEY is required');
  }

  if (!['stdout', 'clipboard', 'tmux', 'frontmost'].includes(bridgeMode)) {
    throw new Error('DOM_BRIDGE_MODE must be one of stdout | clipboard | tmux | frontmost');
  }

  if (bridgeMode === 'tmux' && !tmuxTarget) {
    throw new Error('DOM_BRIDGE_TMUX_TARGET is required when DOM_BRIDGE_MODE=tmux');
  }
}

function dispatchToStdout(job: PulledJob) {
  process.stdout.write(`\n[bridge:${job.id}] ${job.format} @ ${job.createdAt}\n${job.content}\n`);
}

function dispatchToClipboard(job: PulledJob) {
  const result = spawnSync('pbcopy', [], { input: job.content });
  if (result.status !== 0) {
    throw new Error(result.stderr?.toString() || 'pbcopy failed');
  }
  process.stdout.write(`[bridge:${job.id}] copied to clipboard (${job.format})\n`);
}

function dispatchToFrontmost(job: PulledJob) {
  const copyResult = spawnSync('pbcopy', [], { input: job.content });
  if (copyResult.status !== 0) {
    throw new Error(copyResult.stderr?.toString() || 'pbcopy failed');
  }

  if (pasteDelayMs > 0) {
    const start = Date.now();
    while ((Date.now() - start) < pasteDelayMs) {
      // busy wait to keep dependency surface small
    }
  }

  const pasteResult = spawnSync('osascript', [
    '-e',
    'tell application "System Events" to keystroke "v" using command down'
  ]);
  if (pasteResult.status !== 0) {
    throw new Error(pasteResult.stderr?.toString() || 'osascript paste failed');
  }

  if (autoEnter) {
    const enterResult = spawnSync('osascript', [
      '-e',
      'tell application "System Events" to key code 36'
    ]);
    if (enterResult.status !== 0) {
      throw new Error(enterResult.stderr?.toString() || 'osascript enter failed');
    }
  }

  process.stdout.write(`[bridge:${job.id}] pasted to frontmost app (${job.format})\n`);
}

function dispatchToTmux(job: PulledJob) {
  const runTmux = (args: string[], label: string) => {
    const result = spawnSync('tmux', args);
    if (result.status === 0) return;

    const stderr = (result.stderr?.toString() || '').trim();
    const stdout = (result.stdout?.toString() || '').trim();
    const detail = stderr || stdout || `exit=${String(result.status)}`;
    let hint = '';
    if (detail.includes('no server running') || detail.includes('failed to connect')) {
      hint = ' (tmux 세션이 실행 중인지 확인)';
    } else if (detail.includes('can\'t find pane') || detail.includes('can not find pane')) {
      hint = ` (tmux 대상 pane 확인: ${tmuxTarget})`;
    }
    throw new Error(`${label}: ${detail}${hint}`);
  };

  runTmux(['set-buffer', '--', job.content], 'tmux set-buffer failed');
  runTmux(['paste-buffer', '-t', tmuxTarget], 'tmux paste-buffer failed');
  if (autoEnter) runTmux(['send-keys', '-t', tmuxTarget, 'C-m'], 'tmux send-keys failed');

  process.stdout.write(`[bridge:${job.id}] pasted to tmux(${tmuxTarget}) (${job.format})\n`);
}

function dispatchJob(job: PulledJob) {
  if (bridgeMode === 'stdout') {
    dispatchToStdout(job);
    return;
  }
  if (bridgeMode === 'clipboard') {
    dispatchToClipboard(job);
    return;
  }
  if (bridgeMode === 'frontmost') {
    dispatchToFrontmost(job);
    return;
  }
  dispatchToTmux(job);
}

async function pullJobs(): Promise<PulledJob[]> {
  const url = `${serverUrl}/v1/bridge/pull?bridgeKey=${encodeURIComponent(bridgeKey)}&limit=10`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`bridge pull failed: ${response.status}`);
  }

  const data = await response.json() as { jobs?: PulledJob[] };
  return Array.isArray(data.jobs) ? data.jobs : [];
}

async function run() {
  validateConfig();

  process.stdout.write(`bridge client started (${bridgeMode}) -> ${serverUrl}\n`);

  while (true) {
    try {
      const jobs = await pullJobs();
      for (const job of jobs) {
        dispatchJob(job);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      process.stderr.write(`[bridge] ${message}\n`);
    }

    await sleep(Math.max(300, pollMs));
  }
}

void run();
