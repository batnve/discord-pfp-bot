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
5. Mets tes images dans les dossiers ci-dessous, puis lance `npm start`.

## Images

| Dossier | Contenu |
| --- | --- |
| `images/pfp-femme`, `images/pfp-homme` | Photos de profil |
| `images/gif-femme`, `images/gif-homme` | GIFs de profil |
| `images/banniere`, `images/banniere-gif` | Bannières |

- Formats : PNG, JPG, WEBP, GIF, 10 Mo maximum par fichier.
- Tu peux ajouter des images sans redémarrer le bot.
- Toutes les images d'un dossier passent avant qu'une seule ne revienne.
- Tes images ne sont pas envoyées sur GitHub.

En option, `NEKOS_CONTACT` active les images anime de [nekos.best](https://nekos.best) pour `pfp-femme` et `pfp-homme` quand leur dossier est vide. Usage non commercial uniquement.

N'utilise que des images que tu as le droit de publier. Évite les photos de personnes qui n'ont pas donné leur accord.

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
