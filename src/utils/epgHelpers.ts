import type { Channel, EpgProgram } from '../types/iptv';

export function formatTime(ms: number, format: '24h' | '12h'): string {
  const d = new Date(ms);
  return d.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: format === '12h',
  });
}

export function getProgramsForChannel(
  channel: Channel | null | undefined,
  epgIndex: Map<string, EpgProgram[]>,
  nowMs: number
): { current: EpgProgram | null; next: EpgProgram | null; progressPct: number } {
  if (!channel) return { current: null, next: null, progressPct: 0 };

  const keys = [channel.tvgId, channel.tvgName, channel.name, channel.id].filter(
    (k): k is string => Boolean(k)
  );

  let matched: EpgProgram[] | undefined;
  for (const key of keys) {
    const found = epgIndex.get(key.toLowerCase());
    if (found && found.length > 0) {
      matched = found;
      break;
    }
  }

  if (!matched) return { current: null, next: null, progressPct: 0 };

  let current: EpgProgram | null = null;
  let next: EpgProgram | null = null;

  for (let i = 0; i < matched.length; i++) {
    const prog = matched[i];
    if (prog.start <= nowMs && prog.end > nowMs) {
      current = prog;
      next = matched[i + 1] ?? null;
      break;
    }
    if (prog.start > nowMs) {
      next = prog;
      break;
    }
  }

  let progressPct = 0;
  if (current) {
    const total = Math.max(1, current.end - current.start);
    progressPct = Math.min(100, Math.max(0, ((nowMs - current.start) / total) * 100));
  }

  return { current, next, progressPct };
}

export function buildEpgIndex(programs: EpgProgram[]): Map<string, EpgProgram[]> {
  const map = new Map<string, EpgProgram[]>();
  for (const prog of programs) {
    const key = prog.channelId.toLowerCase();
    const list = map.get(key);
    if (list) list.push(prog);
    else map.set(key, [prog]);
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.start - b.start);
  }
  return map;
}
