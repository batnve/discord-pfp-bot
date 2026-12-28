import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

/** Réglages enregistrés dans un fichier : { serveur: { catégorie: salon } }. */
export class Store {
  #writing = Promise.resolve();

  constructor(file) {
    this.file = file;
    this.data = {};
  }

  async load() {
    try {
      this.data = JSON.parse(await readFile(this.file, 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    return this;
  }

  guild(guildId) {
    return this.data[guildId] ?? {};
  }

  targets() {
    return Object.entries(this.data).flatMap(([guildId, categories]) =>
      Object.entries(categories).map(([category, channelId]) => ({ guildId, category, channelId })),
    );
  }

  set(guildId, category, channelId) {
    (this.data[guildId] ??= {})[category] = channelId;
    return this.#save();
  }

  remove(guildId, category) {
    const existed = Boolean(this.data[guildId]?.[category]);
    if (existed) delete this.data[guildId][category];
    return this.#save().then(() => existed);
  }

  // Écrit à côté puis renomme : une coupure ne laisse pas un fichier à moitié écrit.
  #save() {
    const text = JSON.stringify(this.data, null, 2);
    const write = async () => {
      await mkdir(path.dirname(this.file), { recursive: true });
      await writeFile(`${this.file}.tmp`, text);
      await rename(`${this.file}.tmp`, this.file);
    };
    this.#writing = this.#writing.then(write, write);
    return this.#writing;
  }
}
