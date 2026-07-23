# Planify

Application de gestion de planning pour hôtel (SIRH léger) : plannings employés, pointeuse, congés (payés/maladie), gérée par un manager.

Clonée à partir du projet `planning-hotel` (Riad Anyssates) et rebrandée en application générique multi-hôtel.

## Ce qui a changé par rapport à l'original

- Nom, titre et logo : "Riad Anyssates" → "Planify" (nouveau logo SVG dans `public/logo-planify.svg`)
- Départements génériques : "Gestion Riad" → "Gestion Hôtel"
- `package.json` renommé `planify`
- `.env.local` régénéré avec un nouveau `JWT_SECRET` et une base SQLite locale indépendante (`local.db`, pas partagée avec l'app d'origine)
- Aucune fonctionnalité modifiée : plannings, pointeuse, demandes de congés, dashboard manager fonctionnent à l'identique
- **Multilingue (FR / EN / ES)** : sélecteur de langue dans les headers (login, dashboard manager, dashboard employé). Préférence sauvegardée dans le navigateur (localStorage). Traduction de toute l'interface (menus, boutons, formulaires, messages, noms de jours/mois, dates via date-fns), y compris les exports PDF.
- **Palette de couleurs** : bleu marine → violet foncé (au lieu du céladon/taupe d'origine), configurée dans `tailwind.config.js`.
- **Multi-hôtel (multi-tenant)** : Planify peut désormais être utilisé par plusieurs hôtels indépendants, chacun avec ses propres données et ses propres comptes manager. Voir la section dédiée ci-dessous.

## Multi-hôtel : comment ça marche

Chaque hôtel a son propre compte, créé librement depuis `/manager/signup` (nom de l'hôtel, votre nom, email, mot de passe). Toutes les données (employés, plannings, congés, pointeuse, notifications) sont automatiquement rattachées à cet hôtel et invisibles pour les autres hôtels — la base de données est partagée mais chaque enregistrement est cloisonné par un identifiant d'hôtel (`hotel_id`), vérifié à chaque requête API.

Une fois connecté, un manager peut inviter d'autres membres de son équipe (avec leur propre email/mot de passe) depuis l'onglet **Équipe** du tableau de bord — utile si plusieurs personnes doivent gérer le planning du même hôtel. Il n'y a pas d'envoi d'email automatique : le mot de passe temporaire doit être communiqué à la personne concernée par un autre moyen (elle peut ensuite l'utiliser tel quel, il n'y a pas encore de changement de mot de passe en libre-service).

Les liens d'accès employé (`/planning/{token}`) restent inchangés et fonctionnent exactement comme avant, à l'intérieur de l'hôtel auquel l'employé appartient.

**Migration des données existantes** : si l'app tournait déjà en mode mono-hôtel avant cette mise à jour, toutes les données existantes (employés, plannings, etc.) sont automatiquement rattachées à un hôtel "Mon Hôtel" créé pour l'occasion lors du premier démarrage après la migration — rien n'est perdu. Il suffit ensuite de se créer un vrai compte via `/manager/signup` si vous voulez repartir sur un hôtel dédié, ou de renommer "Mon Hôtel" directement en base.

## Démarrage

```bash
npm install
npm run dev
```

L'app tourne sur http://localhost:3000. La base SQLite (`local.db`) se crée automatiquement au premier lancement (schéma auto-initialisé, y compris les tables `hotels` et `managers`).

Créez votre premier compte hôtel sur http://localhost:3000/manager/signup (il n'y a plus de mot de passe manager unique partagé — chaque hôtel a ses propres identifiants).

## Déploiement

Même stack que l'original (Next.js 15 + libsql/Turso), donc déployable sur Vercel de la même façon. Voir `.env.example` pour les variables à configurer en production (notamment `LIBSQL_URL`/`LIBSQL_AUTH_TOKEN` pour une base Turso dédiée à Planify).

## Note technique

Tous les fichiers modifiés ou ajoutés ont été vérifiés syntaxiquement (parsing TypeScript/TSX sans erreur). Un `npm run build` complet en local est recommandé après `npm install` pour confirmer la vérification de types de bout en bout avant mise en production, notamment après un changement de schéma aussi important que le passage au multi-hôtel.
