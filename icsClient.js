import ical from 'node-ical';
import { DateTime } from 'luxon';
import { Cache } from './cache.js';

const BASE_URL = 'https://tapahtumat.vihreaturku.fi';
const TTL_ICS = 20 * 60 * 1000; // 20 minutes

const cache = new Cache();

/**
 * Fetches and parses the ICS feed. Returns a flat array of event objects.
 * Recurring events are expanded for a rolling 13-month window (1 month ago → 12 months ahead).
 *
 * @param {Record<string, string|number>} params - Query params, e.g. { organiser: 42 } or { city: 853 }
 * @returns {Promise<Array>} Array of event objects with Helsinki-timezone datetimes
 */
export async function fetchEvents(params = {}) {
  const query = new URLSearchParams(params).toString();
  const url = `${BASE_URL}/events.ics${query ? '?' + query : ''}`;

  const cached = cache.get(url);
  if (cached) return cached;

  let text;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    text = await res.text();
  } catch (err) {
    throw new Error(`Failed to fetch ICS feed: ${err.message}`);
  }

  let parsed;
  try {
    parsed = ical.parseICS(text);
  } catch (err) {
    throw new Error(`Failed to parse ICS feed: ${err.message}`);
  }

  // Expansion window for recurring events
  const expandStart = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 1 month ago
  const expandEnd = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);  // 1 year ahead

  const events = [];

  for (const key of Object.keys(parsed)) {
    const e = parsed[key];
    if (e.type !== 'VEVENT') continue;

    if (e.rrule) {
      // Expand recurring event into individual instances
      const durationMs = e.end ? (new Date(e.end) - new Date(e.start)) : 0;
      try {
        const dates = e.rrule.between(expandStart, expandEnd, true);
        for (const d of dates) {
          events.push(toEventObject(e, d, new Date(d.getTime() + durationMs)));
        }
      } catch {
        // If RRULE expansion fails, fall back to the base event
        events.push(toEventObject(e, e.start, e.end));
      }
    } else {
      events.push(toEventObject(e, e.start, e.end));
    }
  }

  // Sort chronologically
  events.sort((a, b) => (a.start < b.start ? -1 : 1));

  cache.set(url, events, TTL_ICS);
  return events;
}

function toEventObject(e, start, end) {
  return {
    title: e.summary || '(no title)',
    start: toHelsinkiISO(start),
    end: end ? toHelsinkiISO(end) : null,
    location: e.location || null,
    description: e.description ? e.description.trim() : null,
    url: e.url || null,
    uid: e.uid || null,
  };
}

function toHelsinkiISO(date) {
  if (!date) return null;
  return DateTime.fromJSDate(new Date(date)).setZone('Europe/Helsinki').toISO();
}
