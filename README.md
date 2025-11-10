# Sensr - Détecteur d'entreprises SaaS

Application web SaaS permettant de rechercher et suivre les nouvelles entreprises créées en France via l'API Sirene de l'INSEE, avec enrichissement des données via Dropcontact et notifications par email via Resend.

## 🎯 Fonctionnalités

- **Authentification complète** : inscription, connexion, déconnexion
- **Dashboard utilisateur** : statistiques et vue d'ensemble
- **Gestion des requêtes** : création, modification, suppression
- **Filtres avancés** : code APE, zone géographique (région, département, ville)
- **Fréquences d'exécution** : quotidienne, hebdomadaire ou manuelle
- **Enrichissement automatique** : via l'API Dropcontact (email, téléphone, site web)
- **Rapports par email** : envoi automatique quotidien via Resend (HTML + CSV)
- **Export CSV** : téléchargement des données enrichies

## 🛠 Stack technique

- **Framework** : Next.js 14 (App Router)
- **Base de données** : PostgreSQL avec Prisma ORM
- **Authentification** : NextAuth.js
- **UI** : React + Tailwind CSS
- **Email** : Resend
- **APIs** : INSEE Sirene + Dropcontact

## 📦 Installation

### 1. Cloner le projet

```bash
git clone <votre-repo>
cd sensr-server
```

### 2. Installer les dépendances

```bash
npm install
```

### 3. Configuration de l'environnement

Créez un fichier `.env` à la racine du projet avec les variables suivantes :

```env
# Database (Bolt Cloud PostgreSQL)
DATABASE_URL="postgresql://user:password@host:5432/sensr?schema=public"

# NextAuth
NEXTAUTH_URL="https://votre-domaine.bolt.cloud"
NEXTAUTH_SECRET="générer-avec-openssl-rand-base64-32"

# INSEE API
# Obtenir les credentials sur https://api.insee.fr/
INSEE_CLIENT_ID="votre-client-id"
INSEE_CLIENT_SECRET="votre-client-secret"

# Dropcontact API
# Obtenir la clé sur https://www.dropcontact.com/
DROPCONTACT_API_KEY="votre-api-key"

# Resend Email
# Obtenir la clé sur https://resend.com/
RESEND_API_KEY="votre-resend-api-key"
EMAIL_FROM="noreply@votre-domaine.com"
EMAIL_REPLY="support@votre-domaine.com"

# Configuration
DAILY_CREDIT_CAP="200"

# Cron secret (pour sécuriser l'endpoint)
CRON_SECRET="générer-un-secret-aléatoire"
```

### 4. Initialiser la base de données

```bash
# Générer le client Prisma
npm run db:generate

# Créer les tables dans la base de données
npm run db:push
```

### 5. Lancer en développement

```bash
npm run dev
```

L'application sera accessible sur `http://localhost:3000`

## 🚀 Déploiement sur Bolt Cloud

### 1. Créer un nouveau projet Bolt Cloud

1. Connectez-vous sur [Bolt Cloud](https://bolt.cloud)
2. Créez un nouveau projet
3. Connectez votre repository Git

### 2. Configurer la base de données

1. Dans le dashboard Bolt Cloud, créez une base PostgreSQL
2. Copiez l'URL de connexion
3. Ajoutez-la dans les variables d'environnement (`DATABASE_URL`)

### 3. Configurer les variables d'environnement

Dans les paramètres du projet Bolt Cloud, ajoutez toutes les variables d'environnement listées dans `.env.example`

### 4. Configurer le cron quotidien

Le fichier `vercel.json` contient déjà la configuration du cron :

```json
{
  "crons": [
    {
      "path": "/api/cron/daily",
      "schedule": "0 6 * * *"
    }
  ]
}
```

Sur Bolt Cloud, le cron s'exécutera automatiquement à 06:00 UTC chaque jour.

**Important** : Configurez l'autorisation du cron en ajoutant un header `Authorization: Bearer ${CRON_SECRET}` dans les paramètres du cron.

### 5. Déployer

```bash
git add .
git commit -m "Initial deployment"
git push origin main
```

Le déploiement se fera automatiquement sur Bolt Cloud.

## 📖 Guide d'utilisation

### 1. Créer un compte

1. Accédez à `/register`
2. Remplissez le formulaire d'inscription
3. Vous serez automatiquement connecté après l'inscription

### 2. Créer une requête

1. Accédez à "Nouvelle requête" dans le menu
2. Remplissez les champs :
   - **Nom** : un nom descriptif pour votre requête
   - **Codes APE** : sélectionnez un ou plusieurs codes NAF/APE
   - **Zone géographique** : région, département ou ville (optionnel)
   - **Fréquence** : quotidienne, hebdomadaire ou manuelle
   - **Limite d'enrichissement** : nombre max d'entreprises à enrichir par exécution
3. Activez ou désactivez la requête
4. Cliquez sur "Créer la requête"

### 3. Consulter le dashboard

Le dashboard affiche :
- Nombre total d'entreprises détectées
- Nombre d'entreprises enrichies
- Nombre d'emails trouvés
- Nombre de requêtes actives
- Les 10 dernières entreprises détectées

### 4. Gérer les requêtes

Dans "Mes requêtes", vous pouvez :
- **Exécuter manuellement** une requête
- **Activer/Désactiver** une requête
- **Exporter** les résultats en CSV
- **Supprimer** une requête

### 5. Recevoir les rapports par email

Si une requête est configurée en mode quotidien ou hebdomadaire, vous recevrez automatiquement un email avec :
- Un résumé HTML des nouvelles entreprises
- Un fichier CSV en pièce jointe

## 🔌 APIs utilisées

### INSEE Sirene API

Documentation : https://api.insee.fr/catalogue/

L'API INSEE permet de récupérer les informations des entreprises françaises :
- SIREN/SIRET
- Dénomination
- Code APE/NAF
- Adresse
- Date de création

### Dropcontact API

Documentation : https://www.dropcontact.com/api-documentation

L'API Dropcontact enrichit les données avec :
- Emails professionnels
- Numéros de téléphone
- Sites web
- Profils LinkedIn

### Resend API

Documentation : https://resend.com/docs

L'API Resend permet d'envoyer des emails transactionnels de haute qualité.

## 🗄 Structure de la base de données

### Users
- `id` : identifiant unique
- `email` : email de l'utilisateur
- `passwordHash` : hash du mot de passe
- `name` : nom (optionnel)

### Subscriptions
- `id` : identifiant unique
- `userId` : référence à l'utilisateur
- `name` : nom de la requête
- `apeCodes` : tableau des codes APE
- `region`, `department`, `city` : filtres géographiques
- `frequency` : daily, weekly, manual
- `active` : activée ou non
- `creditCap` : limite d'enrichissement
- `lastRunAt` : dernière exécution

### Companies
- `id` : identifiant unique
- `subscriptionId` : référence à la requête
- `siren`, `siret` : identifiants INSEE
- `name` : nom de l'entreprise
- `nafCode`, `nafLabel` : code et libellé APE
- `address`, `postalCode`, `city`, `department`, `region` : localisation
- `creationDate` : date de création de l'entreprise
- `email`, `phone`, `website` : données enrichies
- `enrichedAt`, `enrichedStatus` : statut d'enrichissement

### Runs
- `id` : identifiant unique
- `subscriptionId` : référence à la requête
- `startedAt`, `endedAt` : début et fin d'exécution
- `inseeCount` : nombre d'entreprises trouvées
- `enrichedCount` : nombre d'entreprises enrichies
- `status` : running, completed, failed

## 🔒 Sécurité

- Les mots de passe sont hashés avec bcrypt
- Les routes protégées nécessitent une authentification
- Les API keys sont stockées dans les variables d'environnement
- Le cron est protégé par un token secret
- Chaque utilisateur ne voit que ses propres données

## 📝 Commandes utiles

```bash
# Développement
npm run dev

# Build de production
npm run build

# Lancer en production
npm start

# Générer le client Prisma
npm run db:generate

# Pousser le schéma vers la base
npm run db:push

# Ouvrir Prisma Studio
npm run db:studio

# Lint
npm run lint
```

## 🤝 Support

Pour toute question ou problème :
- Consultez la documentation des APIs utilisées
- Vérifiez les logs de l'application
- Assurez-vous que toutes les variables d'environnement sont correctement configurées

## 📄 Licence

MIT
