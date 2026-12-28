import path from 'node:path';
import { Client, Events, GatewayIntentBits, MessageFlags } from 'discord.js';
import { autopost, handleAutopost } from './commands.js';
import { ImageSource } from './images.js';
import { Poster } from './poster.js';
import { Store } from './store.js';

const ROOT = path.join(import.meta.dirname, '..');

function readNumber(name, fallback, min, max) {
  const value = Number(process.env[name] || fallback);
  if (Number.isInteger(value) && value >= min && value <= max) return value;
  console.error(`${name} doit être un nombre entier entre ${min} et ${max}.`);
  process.exit(1);
}

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('DISCORD_TOKEN manque. Copie .env.example vers .env et remplis-le.');
  process.exit(1);
}
const intervalMinutes = readNumber('INTERVAL_MINUTES', 10, 1, 1440);
const count = readNumber('IMAGES_PER_POST', 10, 1, 20);

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const store = await new Store(path.join(ROOT, 'data', 'config.json')).load();
const source = new ImageSource({
  root: path.join(ROOT, 'images'),
  contact: process.env.NEKOS_CONTACT?.trim(),
});
const poster = new Poster({
  store,
  source,
  count,
  getChannel: (id) => client.channels.fetch(id),
});

client.once(Events.ClientReady, async () => {
  setInterval(
    () => poster.postAll().catch((error) => console.error('[envoi]', error)),
    intervalMinutes * 60_000,
  );
  try {
    await client.application.commands.set([autopost.toJSON()]);
    console.log(`Connecté : ${client.user.tag}. ${count} images toutes les ${intervalMinutes} min.`);
  } catch (error) {
    console.error('Enregistrement des commandes impossible :', error.message);
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand() || !interaction.inCachedGuild()) return;
  if (interaction.commandName !== 'autopost') return;
  let content;
  try {
    content = await handleAutopost(interaction, { store, poster, source, intervalMinutes });
  } catch (error) {
    console.error('[autopost]', error);
    content = '❌ Une erreur est survenue.';
  }
  await interaction
    .reply({ content, flags: MessageFlags.Ephemeral })
    .catch((error) => console.error('[réponse]', error.message));
});

client.on(Events.Error, (error) => console.error('[client]', error.message));

client.login(token).catch((error) => {
  console.error('Connexion à Discord impossible :', error.message);
  process.exit(1);
});
