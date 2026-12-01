import type { Channel, EpgProgram } from '../types/iptv';

function extractAttribute(line: string, attr: string): string | undefined {
  const regex = new RegExp(`${attr}=(?:"([^"]*)"|'([^']*)'|([^\\s,]*))`, 'i');
  const match = line.match(regex);
  if (!match) return undefined;
  return (match[1] ?? match[2] ?? match[3] ?? '').trim() || undefined;
}

export function parseM3uPlaylist(
  content: string,
  playlistId: string,
  options?: { startingNumber?: number; defaultProxy?: boolean }
): Channel[] {
  const lines = content.split(/\r?\n/);
  const channels: Channel[] = [];
  let channelNumber = options?.startingNumber ?? 1;

  let pendingMeta: {
    name?: string;
    logo?: string;
    group?: string;
    tvgId?: string;
    tvgName?: string;
    tvgChno?: number;
    catchup?: boolean;
    catchupDays?: number;
    userAgent?: string;
  } | null = null;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].trim();
    if (!raw) continue;

    if (raw.startsWith('#EXTINF:')) {
      const commaIdx = raw.lastIndexOf(',');
      const attrPart = commaIdx !== -1 ? raw.slice(0, commaIdx) : raw;
      const titlePart = commaIdx !== -1 ? raw.slice(commaIdx + 1).trim() : '';

      const tvgId = extractAttribute(attrPart, 'tvg-id');
      const tvgName = extractAttribute(attrPart, 'tvg-name');
      const logo = extractAttribute(attrPart, 'tvg-logo');
      const group = extractAttribute(attrPart, 'group-title') || 'Uncategorized';
      const chnoRaw = extractAttribute(attrPart, 'tvg-chno');
      const catchupRaw = extractAttribute(attrPart, 'catchup');
      const catchupDaysRaw = extractAttribute(attrPart, 'catchup-days');

      const parsedChno = chnoRaw ? parseInt(chnoRaw, 10) : NaN;

      pendingMeta = {
        name: titlePart || tvgName || `Channel ${channelNumber}`,
        logo,
        group,
        tvgId,
        tvgName,
        tvgChno: Number.isFinite(parsedChno) && parsedChno > 0 ? parsedChno : undefined,
        catchup: Boolean(catchupRaw && catchupRaw !== 'none'),
        catchupDays: catchupDaysRaw ? parseInt(catchupDaysRaw, 10) || undefined : undefined,
      };
      continue;
    }

    if (raw.startsWith('#EXTGRP:') && pendingMeta) {
      const grp = raw.slice(8).trim();
      if (grp) pendingMeta.group = grp;
      continue;
    }

    if (raw.startsWith('#EXTVLCOPT:http-user-agent=') && pendingMeta) {
      pendingMeta.userAgent = raw.slice('#EXTVLCOPT:http-user-agent='.length).trim();
      continue;
    }

    if (raw.startsWith('#')) {
      continue;
    }

    if (/^https?:\/\//i.test(raw)) {
      const assignedNo = pendingMeta?.tvgChno ?? channelNumber;
      const name = pendingMeta?.name || `Stream ${assignedNo}`;
      const isVod = /\.(mp4|mkv|avi|mov|webm)(\?.*)?$/i.test(raw) || /\/movie\//i.test(raw);

      channels.push({
        id: `${playlistId}_${channels.length}_${assignedNo}`,
        playlistId,
        number: assignedNo,
        name,
        url: raw,
        logo: pendingMeta?.logo,
        group: pendingMeta?.group || 'Uncategorized',
        tvgId: pendingMeta?.tvgId,
        tvgName: pendingMeta?.tvgName,
        userAgent: pendingMeta?.userAgent,
        catchup: pendingMeta?.catchup,
        catchupDays: pendingMeta?.catchupDays,
        isVod,
        useProxy: options?.defaultProxy,
      });

      channelNumber += 1;
      pendingMeta = null;
    }
  }

  return channels;
}

function parseXmltvDate(raw: string | null | undefined): number | null {
  if (!raw) return null;
  // Format: YYYYMMDDHHmmss +0000 or YYYYMMDDHHmmss
  const m = raw.trim().match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:\s*([+-]\d{2})(\d{2}))?/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const min = Number(m[5]);
  const sec = Number(m[6]);

  let utcMs = Date.UTC(year, month, day, hour, min, sec);
  if (m[7] && m[8]) {
    const offsetSign = m[7].startsWith('-') ? -1 : 1;
    const offsetHours = Math.abs(Number(m[7]));
    const offsetMins = Number(m[8]);
    const totalOffsetMs = offsetSign * (offsetHours * 60 + offsetMins) * 60 * 1000;
    utcMs -= totalOffsetMs;
  }
  return utcMs;
}

export function parseXmltvEpg(xmlContent: string): EpgProgram[] {
  const programs: EpgProgram[] = [];
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlContent, 'text/xml');
  const progNodes = doc.getElementsByTagName('programme');

  // Keep a sliding window around now (-12h to +48h) so huge XMLTV files stay snappy
  const now = Date.now();
  const minTime = now - 12 * 3600 * 1000;
  const maxTime = now + 48 * 3600 * 1000;

  for (let i = 0; i < progNodes.length; i++) {
    const node = progNodes[i];
    const channelId = node.getAttribute('channel')?.trim();
    const startMs = parseXmltvDate(node.getAttribute('start'));
    const stopMs = parseXmltvDate(node.getAttribute('stop'));

    if (!channelId || !startMs || !stopMs) continue;
    if (stopMs < minTime || startMs > maxTime) continue;

    const titleEl = node.getElementsByTagName('title')[0];
    const descEl = node.getElementsByTagName('desc')[0];
    const catEl = node.getElementsByTagName('category')[0];

    const title = titleEl?.textContent?.trim();
    if (!title) continue;

    programs.push({
      id: `${channelId}_${startMs}`,
      channelId,
      title,
      description: descEl?.textContent?.trim() || undefined,
      category: catEl?.textContent?.trim() || undefined,
      start: startMs,
      end: stopMs,
    });
  }

  return programs;
}
