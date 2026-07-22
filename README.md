# Planify

Application de gestion de planning pour hôtel (SIRH léger) : plannings employés, pointeuse, congés (payés/maladie), gérée par un manager.

Clonée à partir du projet `planning-hotel` (Riad Anyssates) et rebrandée en application générique multi-hôtel.

## Ce qui a changé par rapport à l'original

- Nom, titre et logo : "Riad Anyssates" → "Planify" (nouveau logo SVG dans `public/logo-planify.svg`)
- Départements génériques : "Gestion Riad" → "Gestion Hôtel"
- `package.json` renommé `planify`
- `.env.local` régénéré avec un nouveau `JWT_SECRET` et une base SQLite locale indépendante (`local.db`, pas partagée avec l'app d'origine)
- Aucune fonctionnalité modifiée : plannings, pointeuse, demandes de congés, dashboard manager fonctionnent à l'identique
- **Multilingue (FR / EN / ES)** : sélecteur de langue dans les headers (login, dashboard manager, dashboard employé). Préférence sauvegardée dans le navigateur (localStorage). Traduction de toute l'interface (menus, boutons, formulaires, messages, noms de jours/mois, dates via date-fns). Les exports PDF restent en français pour l'instant.

## Démarrage

```bash
npm install
npm run dev
```

L'app tourne sur http://localhost:3000. La base SQLite (`local.db`) se crée automatiquement au premier lancement (schéma auto-initialisé).

Mot de passe manager par défaut (à changer dans `.env.local`) : `planify-admin-2026`

## Déploiement

Même stack que l'original (Next.js 15 + libsql/Turso), donc déployable sur Vercel de la même façon. Voir `.env.example` pour les variables à configurer en production (notamment `LIBSQL_URL`/`LIBSQL_AUTH_TOKEN` pour une base Turso dédiée à Planify).

## Note technique

L'installation des dépendances (`npm install`) n'a pas pu être vérifiée dans l'environnement de développement (réseau sandbox trop lent pour extraire les paquets volumineux comme `next`). Le code source a été vérifié manuellement (recherche exhaustive des références à l'ancienne marque, relecture des fichiers modifiés) mais un premier `npm install && npm run build` en local est recommandé pour confirmer que tout compile.
