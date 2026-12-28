import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { AttachmentBuilder, EmbedBuilder, RESTJSONErrorCodes } from 'discord.js';
import { CATEGORIES } from './images.js';

const COLOR = 0x7b5cff;

export function buildMessage(image, category) {
  const embed = new EmbedBuilder().setColor(COLOR).setTimestamp();
  const footer = [CATEGORIES[category].label, image.credit].filter(Boolean).join(' • ');
  embed.setFooter({ text: footer.slice(0, 2048) });
  if (image.url) return { embeds: [embed.setImage(image.url)] };
  // Nom neutre : le nom d'origine peut contenir des caractères refusés par Discord.
  const name = `image${path.extname(image.file).toLowerCase()}`;
  return {
    embeds: [embed.setImage(`attachment://${name}`)],
    files: [new AttachmentBuilder(image.file, { name })],
  };
}

export class Poster {
  #busy = new Set();

  constructor({ store, source, getChannel, count = 10, delayMs = 1500 }) {
    Object.assign(this, { store, source, getChannel, count, delayMs });
  }

  /** Envoie une série dans tous les salons réglés. */
  async postAll(guildId) {
    const targets = this.store.targets().filter((t) => !guildId || t.guildId === guildId);
    const sent = await Promise.all(targets.map((target) => this.post(target)));
    return sent.reduce((total, n) => total + n, 0);
  }

  /** Envoie les images une par une et renvoie le nombre envoyé. */
  async post({ guildId, category, channelId }) {
    const key = `${guildId}:${category}`;
    if (!CATEGORIES[category] || this.#busy.has(key)) return 0;
    this.#busy.add(key);
    let sent = 0;
    try {
      const images = await this.source.pick(category, this.count, key);
      if (images.length === 0) {
        console.warn(`[${category}] aucune image : ajoute des fichiers dans images/${category}`);
        return 0;
      }
      const channel = await this.getChannel(channelId);
      for (const image of images) {
        // Arrêt immédiat si la catégorie a été retirée ou déplacée entre-temps.
        if (this.store.guild(guildId)[category] !== channelId) break;
        if (sent > 0) await sleep(this.delayMs);
        await channel.send(buildMessage(image, category));
        sent++;
      }
    } catch (error) {
      console.error(`[${category}] envoi arrêté :`, error.message);
      if (error.code === RESTJSONErrorCodes.UnknownChannel) {
        await this.store.remove(guildId, category);
      }
    } finally {
      this.#busy.delete(key);
    }
    return sent;
  }
}
