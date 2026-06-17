# Khassida API

API backend **NestJS** centralisée pour le contenu des khassidas (textes, traductions, audios, synchronisation). Elle sert de source de données pour un studio vidéo externe — pas d'upload ni de génération vidéo ici.

## Stack

- NestJS + TypeScript
- Prisma ORM + PostgreSQL
- Swagger (`/api/docs`)
- class-validator / class-transformer

## Installation

```bash
cd khassida-api
cp .env.sample .env
# Éditez DATABASE_URL, PORT, CORS_ORIGIN

npm install
npm run prisma:migrate
npm run start:dev
```

L'API démarre sur `http://localhost:3001/api/v1`  
Documentation interactive : `http://localhost:3001/api/docs`

## Configuration (.env)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | URL PostgreSQL |
| `PORT` | Port HTTP (défaut `3001`) |
| `CORS_ORIGIN` | Origines autorisées, séparées par `,` ou `*` |

## Import des données texte

Structure attendue :

```
data/
  asiru/
    Arabic/Asiru-ar.txt
    French/Asiru-fr.txt
    Trans/Asiru-tr.txt
    English/Asiru-en.txt    (optionnel)
    Italian/Asiru-it.txt    (optionnel)
  asmaa_ahli_badrin/
    ...
```

Chaque ligne = un verset (ligne 1 = verset 1).

```bash
# Importer tout le dossier data/
npm run import

# Chemin personnalisé
npm run import -- --dataDir=../data

# Un seul khassida
npm run import -- --khassida=asiru

# Simulation sans écriture
npm run import:dry
```

## Scripts npm

| Script | Description |
|--------|-------------|
| `start:dev` | Développement avec rechargement |
| `build` / `start` | Production |
| `prisma:generate` | Génère le client Prisma |
| `prisma:migrate` | Migrations base de données |
| `prisma:studio` | Interface Prisma Studio |
| `import` | Import des fichiers texte |
| `import:dry` | Import en mode simulation |

## Endpoints (`/api/v1`)

### Khassidas

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/khassidas` | Liste (`?category=`) |
| GET | `/khassidas/:id` | Détail par ID |
| GET | `/khassidas/slug/:slug` | Détail par slug |
| GET | `/khassidas/:id/verses` | Versets (`?lang=fr\|en\|it\|all`) |
| GET | `/khassidas/:id/audios` | Audios du khassida |

### Récitateurs

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/reciters` | Liste avec compteur d'audios |
| GET | `/reciters/:id` | Détail + audios associés |

### Synchronisation

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/audios/:id/sync` | Sync complète (`?revision=`) |
| GET | `/audios/:id/sync/verse/:verseNumber` | Timing d'un verset |
| POST | `/audios/:id/sync` | Enregistrer / remplacer une sync |

Body POST `/audios/:id/sync` :

```json
{
  "revision": 1,
  "syncData": [
    { "verseId": "uuid", "startTime": 12.53, "endTime": 18.2 }
  ]
}
```

Les temps sont **toujours en secondes flottantes** (jamais HH:MM:SS).

## Modèles de données

- **Khassida** — métadonnées + flags de traduction
- **Verse** — textes par verset (arabe, transcription, traductions)
- **Reciter** — récitateurs
- **Audio** — fichier audio lié à un khassida + récitateur
- **AudioSync** — synchronisation audio ↔ verset (`startTime`, `endTime`, `revision`)

## Administration (`/api/v1/admin/*`)

Header requis : `X-Admin-Key: <ADMIN_API_KEY>`

| Route | Description |
|-------|-------------|
| `GET /admin/stats` | Statistiques globales |
| `POST/PATCH/DELETE /admin/khassidas` | CRUD khassidas |
| `POST /admin/khassidas/:id/verses` | Ajouter un verset |
| `PATCH/DELETE /admin/verses/:id` | Modifier / supprimer un verset |
| `POST /admin/khassidas/:id/verses/reorder` | Réordonner |
| `POST/PATCH/DELETE /admin/reciters` | CRUD récitateurs |
| `POST/PATCH/DELETE /admin/audios` | CRUD audios |
| `POST /admin/upload/audio` | Upload MP3 (multipart `file`) |
| `POST /admin/upload/image` | Upload image récitateur |

Fichiers uploadés servis sur `http://localhost:3001/uploads/...`

## Intégration khassida-web

Le studio web (`khassida-web`) consomme cette API comme source unique de données.
Configurez dans `khassida-web/.env` :

```
KHASSIDA_API_URL=http://localhost:3001/api/v1
KHASSIDA_API_PUBLIC_URL=http://localhost:3001
KHASSIDA_API_KEY=<même valeur que ADMIN_API_KEY>
```

- `audioUrl` est un chemin/URL stocké en base (stockage local)
- Les audios et récitateurs peuvent être insérés via Prisma Studio ou un futur script dédié
