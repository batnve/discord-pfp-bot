import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { MAX_BYTES, purrbot, shuffle, wallhaven } from './online.js';

// Wallhaven classe en « tout public » des images parfois suggestives : on les écarte.
const NOT =
  '-loli -underwear -swimwear -bikini -cleavage -ass -leotard -bunnysuit -stockings -thighs -"thigh-highs" -"bare shoulders"';

/** Catégories du bot. `online` : API utilisée quand le dossier est vide. */
export const CATEGORIES = {
  'pfp-femme': {
    label: 'PFP femme',
    online: wallhaven({ query: `"anime girls" ${NOT}`, ratios: '1x1' }),
  },
  'pfp-homme': {
    label: 'PFP homme',
    online: wallhaven({ query: `"anime boys" ${NOT}`, ratios: '1x1' }),
  },
  'gif-femme': { label: 'GIF femme', online: purrbot() },
  'gif-homme': { label: 'GIF homme', online: purrbot() },
  banniere: { label: 'Bannière', online: wallhaven({ query: NOT, ratios: '21x9,32x9,48x9' }) },
  'banniere-gif': { label: 'Bannière GIF', online: null },
};

const MAX_RECENT = 1000;
const EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);

export class ImageSource {
  #recent = new Map();

  constructor({ root, fetchFn = fetch }) {
    Object.assign(this, { root, fetchFn });
  }

  /** Renvoie au plus `count` images : { file } ou { url, page, credit }. */
  async pick(category, count, key = category) {
    const files = await this.listFiles(category);
    if (files.length > 0) return this.#pickFiles(files, count, key);
    const { online } = CATEGORIES[category];
    return online ? this.#pickOnline(online, count, key) : [];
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

  // Écarte les images déjà envoyées, sauf s'il n'y en a plus assez de nouvelles.
  async #pickOnline(online, count, key) {
    const seen = this.#recent.get(key) ?? new Set();
    const images = await online(this.fetchFn);
    const found = shuffle([...new Map(images.map((image) => [image.url, image])).values()]);
    const fresh = found.filter((image) => !seen.has(image.url));
    const old = found.filter((image) => seen.has(image.url));
    const picked = [...fresh, ...old].slice(0, count);
    for (const { url } of picked) seen.add(url);
    for (const url of seen) {
      if (seen.size <= MAX_RECENT) break;
      seen.delete(url);
    }
    this.#recent.set(key, seen);
    return picked;
  }
}
