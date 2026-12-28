import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { autopost, handleAutopost } from '../src/commands.js';
import { ImageSource } from '../src/images.js';
import { Poster } from '../src/poster.js';
import { Store } from '../src/store.js';

async function setup(t, names = []) {
  const root = await mkdtemp(path.join(tmpdir(), 'pfp-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'banniere'));
  for (const name of names) await writeFile(path.join(root, 'banniere', name), 'x');
  const store = await new Store(path.join(root, 'data', 'config.json')).load();
  await store.set('g', 'banniere', 'c');
  return { root, store, source: new ImageSource({ root }) };
}
const pngs = (n) => Array.from({ length: n }, (_, i) => `${i}.png`);
const target = { guildId: 'g', category: 'banniere', channelId: 'c' };

test('envoie 10 images différentes, une par message', async (t) => {
  const { store, source } = await setup(t, pngs(15));
  const messages = [];
  let sending = 0;
  const channel = {
    async send(message) {
      assert.equal(++sending, 1, 'deux envois en même temps');
      await new Promise((resolve) => setTimeout(resolve, 2));
      sending--;
      messages.push(message);
    },
  };
  const poster = new Poster({ store, source, getChannel: async () => channel, delayMs: 1 });
  const [first, second] = await Promise.all([poster.post(target), poster.post(target)]);
  assert.deepEqual([first, second], [10, 0], 'une série en cours bloque la suivante');
  assert.equal(new Set(messages.map((m) => m.files[0].attachment)).size, 10);
  assert.ok(messages.every((m) => m.files.length === 1));
  assert.equal(messages[0].embeds[0].data.image.url, 'attachment://image.png');
});

test('toutes les images passent avant une répétition', async (t) => {
  const { source } = await setup(t, [...pngs(15), 'notes.txt', '.gitkeep']);
  const files = (await source.pick('banniere', 10)).concat(await source.pick('banniere', 10));
  assert.equal(new Set(files.slice(0, 15).map((i) => i.file)).size, 15);
  assert.equal(new Set(files.slice(10).map((i) => i.file)).size, 10);
});

test('un petit dossier envoie seulement ce qu\'il a', async (t) => {
  const { source } = await setup(t, pngs(3));
  assert.equal((await source.pick('banniere', 10)).length, 3);
});

test('l\'API en ligne ne sert que si un contact est donné', async (t) => {
  const { root } = await setup(t);
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push([url, init.headers['User-Agent']]);
    return { ok: true, json: async () => ({ results: [{ url: 'https://x/a.png', artist_name: 'A' }] }) };
  };
  assert.deepEqual(await new ImageSource({ root, fetchFn }).pick('pfp-femme', 10), []);
  assert.equal(calls.length, 0);
  const online = new ImageSource({ root, fetchFn, contact: 'moi' });
  assert.deepEqual(await online.pick('pfp-femme', 10), [{ url: 'https://x/a.png', credit: 'A' }]);
  assert.deepEqual(calls, [['https://nekos.best/api/v2/waifu?amount=10', 'DiscordPfpBot (moi)']]);
});

test('les réglages survivent à un redémarrage, un salon supprimé est retiré', async (t) => {
  const { store, source } = await setup(t, pngs(2));
  assert.deepEqual((await new Store(store.file).load()).targets(), [target]);
  const getChannel = async () => {
    throw Object.assign(new Error('Unknown Channel'), { code: 10003 });
  };
  assert.equal(await new Poster({ store, source, getChannel }).post(target), 0);
  assert.deepEqual((await new Store(store.file).load()).targets(), []);
});

test('retirer la catégorie arrête la série en cours', async (t) => {
  const { store, source } = await setup(t, pngs(10));
  const channel = { send: () => store.remove('g', 'banniere') };
  const poster = new Poster({ store, source, getChannel: async () => channel, delayMs: 1 });
  assert.equal(await poster.post(target), 1);
});

test('commandes set, status et remove', async (t) => {
  autopost.toJSON();
  const { store, source } = await setup(t);
  const poster = new Poster({ store, source });
  const run = (sub, allowed = true) =>
    handleAutopost(
      {
        guildId: 'g',
        guild: { members: { me: {} } },
        options: {
          getSubcommand: () => sub,
          getString: () => 'pfp-homme',
          getChannel: () => ({ id: '42', permissionsFor: () => ({ has: () => allowed }) }),
        },
      },
      { store, source, poster, intervalMinutes: 10 },
    );
  assert.match(await run('set', false), /Il me faut/);
  assert.match(await run('set'), /10 images toutes les 10 min[^]*est vide/);
  assert.match(await run('status'), /PFP homme\*\* : <#42>/);
  assert.match(await run('remove'), /arrêté/);
  assert.match(await run('remove'), /pas réglée/);
});
