import { fetchEvents } from './icsClient.js';
import { resolveMunicipality, resolveRegion } from './municipalities.js';
import { searchOrganiser } from './apiClient.js';

/**
 * Resolves filter_type + filter_name to ICS feed query params.
 * Returns { params } on success or { error: string } on failure.
 */
async function resolveFilter(filterType, filterName) {
  if (filterType === 'city') {
    const id = resolveMunicipality(filterName);
    if (id === null) {
      return {
        error:
          `Unknown city '${filterName}'. ` +
          `Use the Finnish municipality name, e.g. "Turku", "Helsinki", "Tampere". ` +
          `If the city is missing, it can be added to the municipalities lookup.`,
      };
    }
    return { params: { city: id } };
  }

  if (filterType === 'region') {
    const id = resolveRegion(filterName);
    if (id === null) {
      return {
        error:
          `Unknown region '${filterName}'. ` +
          `Use the Finnish maakunta name, e.g. "Varsinais-Suomi", "Uusimaa", "Pirkanmaa".`,
      };
    }
    return { params: { region: id } };
  }

  if (filterType === 'organiser') {
    let results;
    try {
      results = await searchOrganiser(filterName);
    } catch (err) {
      return { error: `Failed to look up organiser: ${err.message}` };
    }
    if (!results || results.length === 0) {
      return {
        error: `No organiser found matching '${filterName}'. Try find_organiser to see available options.`,
      };
    }
    const match = results[0];
    const note = results.length > 1 ? ` (multiple matches found; using '${match.name}')` : '';
    return { params: { organiser: match.id }, note };
  }

  return {
    error: `Unknown filter_type '${filterType}'. Use 'city', 'region', or 'organiser'.`,
  };
}

// ─── Tool handlers ────────────────────────────────────────────────────────────

export async function getUpcomingEvents({ filter_type, filter_name, days_ahead = 14 }) {
  const resolved = await resolveFilter(filter_type, filter_name);
  if (resolved.error) return resolved.error;

  let events;
  try {
    events = await fetchEvents(resolved.params);
  } catch (err) {
    return `Failed to fetch events: ${err.message}`;
  }

  const now = new Date().toISOString();
  const cutoff = new Date(Date.now() + days_ahead * 24 * 60 * 60 * 1000).toISOString();

  const result = events.filter(e => e.start >= now && e.start <= cutoff);
  return resolved.note ? { note: resolved.note, events: result } : result;
}

export async function searchEvents({ filter_type, filter_name, keyword, days_ahead = 60 }) {
  const resolved = await resolveFilter(filter_type, filter_name);
  if (resolved.error) return resolved.error;

  let events;
  try {
    events = await fetchEvents(resolved.params);
  } catch (err) {
    return `Failed to fetch events: ${err.message}`;
  }

  const now = new Date().toISOString();
  const cutoff = new Date(Date.now() + days_ahead * 24 * 60 * 60 * 1000).toISOString();
  const kw = keyword.toLowerCase();

  const result = events.filter(
    e =>
      e.start >= now &&
      e.start <= cutoff &&
      ((e.title && e.title.toLowerCase().includes(kw)) ||
        (e.description && e.description.toLowerCase().includes(kw)))
  );
  return resolved.note ? { note: resolved.note, events: result } : result;
}

export async function getEventsByDateRange({ filter_type, filter_name, start_date, end_date }) {
  const resolved = await resolveFilter(filter_type, filter_name);
  if (resolved.error) return resolved.error;

  let events;
  try {
    events = await fetchEvents(resolved.params);
  } catch (err) {
    return `Failed to fetch events: ${err.message}`;
  }

  // Accept plain dates (YYYY-MM-DD) or full ISO strings
  const from = start_date.length === 10 ? start_date + 'T00:00:00' : start_date;
  const to = end_date.length === 10 ? end_date + 'T23:59:59' : end_date;

  const result = events.filter(e => e.start >= from && e.start <= to);
  return resolved.note ? { note: resolved.note, events: result } : result;
}

export async function findOrganiser({ name }) {
  let results;
  try {
    results = await searchOrganiser(name);
  } catch (err) {
    return `Failed to search for organiser: ${err.message}`;
  }
  if (!results || results.length === 0) {
    return `No organisers found matching '${name}'.`;
  }
  return results;
}
