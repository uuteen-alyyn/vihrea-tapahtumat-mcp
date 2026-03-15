import { Cache } from './cache.js';

const BASE_URL = 'https://tapahtumat.vihreaturku.fi';
const TTL_API = 60 * 60 * 1000; // 60 minutes

const cache = new Cache();

/**
 * Searches for organisers by name.
 * @param {string} name
 * @returns {Promise<Array<{id: number, name: string}>>}
 */
export async function searchOrganiser(name) {
  const url = `${BASE_URL}/api/v1/organisers/search?name=${encodeURIComponent(name)}`;
  const cached = cache.get(url);
  if (cached) return cached;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  cache.set(url, data, TTL_API);
  return data;
}
