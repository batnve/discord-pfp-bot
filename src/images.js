import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';

/** Catégories du bot. `online` : sources nekos.best si le dossier est vide. */
export const CATEGORIES = {
  'pfp-femme': { label: 'PFP femme', online: ['waifu'] },
  'pfp-homme': { label: 'PFP homme', online: ['husbando'] },
  'gif-femme': { label: 'GIF femme', online: [] },
  'gif-homme': { label: 'GIF homme', online: [] },
  banniere: { label: 'Bannière', online: [] },
  'banniere-gif': { label: 'Bannière GIF', online: [] },
};

const EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);
const MAX_BYTES = 10 * 1024 * 1024; // limite d'envoi de Discord pour un bot

export class ImageSource {
  #recent = new Map();

  constructor({ root, contact = '', fetchFn = fetch }) {
    Object.assign(this, { root, contact, fetchFn });
  }

  /** Renvoie au plus `count` images : { file } ou { url, credit }. */
  async pick(category, count, key = category) {
    const files = await this.listFiles(category);
    if (files.length > 0) return this.#pickFiles(files, count, key);
    const { online } = CATEGORIES[category];
    if (!this.contact || online.length === 0) return [];
    return this.#pickOnline(online[Math.floor(Math.random() * online.length)], count);
  }

  async listFiles(category) {
    const dir = path.join(this.root, category);
    let names;
    try {
      names = await readdir(dir);
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw error;
    }
    const files = [];
    for (const name of names) {
      if (!EXTENSIONS.has(path.extname(name).toLowerCase())) continue;
      const file = path.join(dir, name);
      const info = await stat(file);
      if (!info.isFile()) continue;
      if (info.size > MAX_BYTES) console.warn(`[images] ignorée, plus de 10 Mo : ${file}`);
      else files.push(file);
    }
    return files;
  }

  // Toutes les images du dossier passent avant qu'une seule ne revienne.
  #pickFiles(files, count, key) {
    const seen = this.#recent.get(key) ?? new Set();
    const fresh = shuffle(files.filter((file) => !seen.has(file)));
    const picked = fresh.slice(0, count);
    if (picked.length < count) {
      seen.clear();
      const rest = shuffle(files.filter((file) => !picked.includes(file)));
      picked.push(...rest.slice(0, count - picked.length));
    }
    for (const file of picked) seen.add(file);
    this.#recent.set(key, seen);
    return picked.map((file) => ({ file }));
  }

  async #pickOnline(endpoint, count) {
    const response = await this.fetchFn(
      `https://nekos.best/api/v2/${endpoint}?amount=${Math.min(count, 20)}`,
      {
        headers: { 'User-Agent': `DiscordPfpBot (${this.contact})` },
        signal: AbortSignal.timeout(15_000),
      },
    );
    if (!response.ok) throw new Error(`nekos.best a répondu ${response.status}`);
    const { results } = await response.json();
    return results.map((item) => ({ url: item.url, credit: item.artist_name || item.anime_name }));
  }
}

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
