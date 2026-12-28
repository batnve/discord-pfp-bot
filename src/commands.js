import {
  ChannelType,
  InteractionContextType,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import { CATEGORIES } from './images.js';

const choices = Object.entries(CATEGORIES).map(([value, { label }]) => ({ name: label, value }));
const categoryOption = (option) =>
  option
    .setName('categorie')
    .setDescription('Type d\'images')
    .setRequired(true)
    .addChoices(...choices);

export const autopost = new SlashCommandBuilder()
  .setName('autopost')
  .setDescription('Règle l\'envoi automatique d\'images')
  .setContexts(InteractionContextType.Guild)
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand((sub) =>
    sub
      .setName('set')
      .setDescription('Envoie une catégorie dans un salon')
      .addStringOption(categoryOption)
      .addChannelOption((option) =>
        option
          .setName('salon')
          .setDescription('Salon où poster')
          .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
          .setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('remove')
      .setDescription('Arrête l\'envoi d\'une catégorie')
      .addStringOption(categoryOption),
  )
  .addSubcommand((sub) => sub.setName('status').setDescription('Affiche les réglages'))
  .addSubcommand((sub) => sub.setName('now').setDescription('Envoie une série tout de suite'));

const NEEDED = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.EmbedLinks,
  PermissionFlagsBits.AttachFiles,
];

export async function handleAutopost(interaction, { store, poster, source, intervalMinutes }) {
  const { guildId, options } = interaction;
  switch (options.getSubcommand()) {
    case 'set': {
      const category = options.getString('categorie', true);
      const channel = options.getChannel('salon', true);
      if (!channel.permissionsFor(interaction.guild.members.me).has(NEEDED)) {
        return `❌ Il me faut dans ${channel} : Voir le salon, Envoyer des messages, Intégrer des liens, Joindre des fichiers.`;
      }
      await store.set(guildId, category, channel.id);
      const { label, online } = CATEGORIES[category];
      const files = await source.listFiles(category);
      const empty = files.length === 0 && !(source.contact && online.length);
      return `✅ **${label}** → ${channel}, ${poster.count} images toutes les ${intervalMinutes} min.${
        empty ? `\n⚠️ Le dossier \`images/${category}\` est vide : ajoute des images dedans.` : ''
      }`;
    }
    case 'remove': {
      const category = options.getString('categorie', true);
      const existed = await store.remove(guildId, category);
      return existed ? `🗑️ **${CATEGORIES[category].label}** arrêté.` : 'Cette catégorie n\'est pas réglée.';
    }
    case 'status': {
      const lines = Object.entries(store.guild(guildId)).map(
        ([category, channelId]) => `• **${CATEGORIES[category]?.label ?? category}** : <#${channelId}>`,
      );
      return lines.length ? `**Envoi automatique**\n${lines.join('\n')}` : 'Rien n\'est réglé. Utilise `/autopost set`.';
    }
    case 'now': {
      if (Object.keys(store.guild(guildId)).length === 0) return 'Rien n\'est réglé. Utilise `/autopost set`.';
      poster.postAll(guildId).catch((error) => console.error('[now]', error));
      return '📤 C\'est parti.';
    }
  }
}
