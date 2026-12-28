# 🖼️ discord-pfp-bot

Un bot Discord qui poste tout seul des photos de profil, des GIFs et des bannières : 10 images, une par une, toutes les 10 minutes, dans les salons de ton choix.

## Installation

Il faut [Node.js](https://nodejs.org) 22.12 ou plus récent.

1. Sur le [portail développeur Discord](https://discord.com/developers/applications), crée une application. Dans **Bot**, clique sur **Reset Token** et copie le token. Ne le partage jamais.
2. Dans **OAuth2 > URL Generator**, coche `bot` et `applications.commands`, puis **View Channels**, **Send Messages**, **Embed Links** et **Attach Files**. Ouvre l'URL générée pour inviter le bot.
3. Installe le projet :

   ```sh
   npm install
   cp .env.example .env
   ```

4. Colle le token dans `.env`.
5. Lance `npm start`. Le bot trouve ses images tout seul.

## Images

Quand le dossier d'une catégorie est vide, le bot va chercher des images anime en ligne, sans clé API. Dès que tu y mets tes propres fichiers, il n'utilise plus qu'eux.

| Catégorie | Dossier | API utilisée si le dossier est vide |
| --- | --- | --- |
| PFP femme, PFP homme | `images/pfp-femme`, `images/pfp-homme` | [Wallhaven](https://wallhaven.cc) |
| GIF femme, GIF homme | `images/gif-femme`, `images/gif-homme` | [PurrBot](https://docs.purrbot.site/api/) (réactions anime, non triées par genre) |
| Bannière | `images/banniere` | [Wallhaven](https://wallhaven.cc) |
| Bannière GIF | `images/banniere-gif` | Aucune : ajoute tes fichiers |

- Seul le contenu classé tout public par Wallhaven est demandé. Le tri est fait par le site : une erreur de classement reste possible.
- Tes fichiers : PNG, JPG, WEBP ou GIF, 10 Mo maximum. Tu peux en ajouter sans redémarrer le bot. Git les ignore.
- Le bot évite de reposter la même image tant qu'il en trouve de nouvelles.

Les images en ligne appartiennent à leurs auteurs ; le bot indique le site d'origine. N'utilise que des images que tu as le droit de publier, et évite les photos de personnes qui n'ont pas donné leur accord.

## Commandes

Réservées aux membres qui ont la permission **Gérer le serveur**.

| Commande | Effet |
| --- | --- |
| `/autopost set categorie salon` | Envoie une catégorie dans un salon |
| `/autopost remove categorie` | Arrête une catégorie |
| `/autopost status` | Affiche les réglages |
| `/autopost now` | Envoie une série tout de suite |

## Réglages

Dans `.env` : `INTERVAL_MINUTES` (10 par défaut) et `IMAGES_PER_POST` (10 par défaut, 20 maximum).

## Licence

[MIT](LICENSE)
