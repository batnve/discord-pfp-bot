const HEADERS = { 'User-Agent': 'DiscordPfpBot/1.1' };
const TIMEOUT_MS = 20_000;
export const MAX_BYTES = 10 * 1024 * 1024; // limite d'envoi de Discord pour un bot

const REACTIONS = ['angry', 'blush', 'comfy', 'cry', 'dance', 'fluff', 'pat', 'poke', 'pout', 'smile'];

export function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function get(url, fetchFn) {
  const response = await fetchFn(url, {
    headers: HEADERS,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`${new URL(url).hostname} a répondu ${response.status}`);
  return response;
}

/** Images de wallhaven.cc, limitées au contenu tout public (purity=100). */
export function wallhaven({ query = '', ratios }) {
  return async (fetchFn) => {
    const url = new URL('https://wallhaven.cc/api/v1/search');
    url.search = new URLSearchParams({
      q: query, categories: '010', purity: '100', ratios, sorting: 'random',
    });
    const { data } = await (await get(url, fetchFn)).json();
    return data
      .filter((item) => item.purity === 'sfw' && item.file_size <= MAX_BYTES)
      .map((item) => ({ url: item.path, page: item.url, credit: 'wallhaven.cc' }));
  };
}

/** GIFs de réactions anime de purrbot.site, une API faite pour les bots Discord. */
export function purrbot() {
  return async (fetchFn) => {
    const lists = await Promise.all(
      shuffle(REACTIONS).slice(0, 4).map(async (reaction) => {
        const url = `https://api.purrbot.site/v2/list/sfw/${reaction}/gif`;
        return (await (await get(url, fetchFn)).json()).links;
      }),
    );
    return lists.flat().map((url) => ({ url, credit: 'purrbot.site' }));
  };
}

/** Télécharge une image pour l'envoyer en pièce jointe. */
export async function download(url, fetchFn = fetch) {
  const response = await get(url, fetchFn);
  const type = response.headers.get('content-type') ?? '';
  if (!type.startsWith('image/')) throw new Error(`pas une image : ${url}`);
  if (Number(response.headers.get('content-length')) > MAX_BYTES) {
    await response.body?.cancel();
    throw new Error(`plus de 10 Mo : ${url}`);
  }
  const data = Buffer.from(await response.arrayBuffer());
  if (data.length > MAX_BYTES) throw new Error(`plus de 10 Mo : ${url}`);
  return data;
}
