# Guide de déploiement Bolt Cloud

Ce guide vous accompagne pas à pas pour déployer l'application Sensr sur Bolt Cloud.

## Prérequis

Avant de commencer, assurez-vous d'avoir :
1. Un compte Bolt Cloud
2. Les credentials pour les APIs :
   - **INSEE API** : https://api.insee.fr/
   - **Dropcontact API** : https://www.dropcontact.com/
   - **Resend API** : https://resend.com/

## Étape 1 : Créer un projet Bolt Cloud

1. Connectez-vous sur https://bolt.cloud
2. Cliquez sur "New Project"
3. Importez ce repository Git
4. Sélectionnez le framework : **Next.js**

## Étape 2 : Configurer la base de données PostgreSQL

1. Dans le dashboard Bolt Cloud, allez dans l'onglet "Database"
2. Cliquez sur "Create Database"
3. Sélectionnez **PostgreSQL**
4. Notez l'URL de connexion fournie (elle ressemble à : `postgresql://user:pass@host:5432/db`)

## Étape 3 : Configurer les variables d'environnement

Dans l'onglet "Settings" > "Environment Variables", ajoutez les variables suivantes :

### Base de données
```
DATABASE_URL=postgresql://user:pass@host:5432/db
```
(Remplacez par l'URL fournie à l'étape 2)

### NextAuth
```
NEXTAUTH_URL=https://votre-projet.bolt.cloud
NEXTAUTH_SECRET=
```

Pour générer `NEXTAUTH_SECRET`, utilisez :
```bash
openssl rand -base64 32
```

### INSEE API

Rendez-vous sur https://api.insee.fr/ pour obtenir vos credentials :
1. Créez un compte
2. Créez une application
3. Copiez le Client ID et Client Secret

```
INSEE_CLIENT_ID=votre_client_id
INSEE_CLIENT_SECRET=votre_client_secret
```

### Dropcontact API

Rendez-vous sur https://www.dropcontact.com/ :
1. Créez un compte
2. Souscrivez à un plan (ils ont un essai gratuit)
3. Copiez votre API key

```
DROPCONTACT_API_KEY=votre_api_key
```

### Resend API

Rendez-vous sur https://resend.com/ :
1. Créez un compte
2. Ajoutez et vérifiez votre domaine d'envoi
3. Créez une API key

```
RESEND_API_KEY=votre_api_key
EMAIL_FROM=noreply@votre-domaine.com
EMAIL_REPLY=support@votre-domaine.com
```

### Configuration générale
```
DAILY_CREDIT_CAP=200
CRON_SECRET=
```

Pour générer `CRON_SECRET` :
```bash
openssl rand -base64 32
```

## Étape 4 : Configurer le cron quotidien

Le fichier `vercel.json` contient déjà la configuration :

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

Sur Bolt Cloud :
1. Allez dans "Settings" > "Cron Jobs"
2. Le cron devrait apparaître automatiquement
3. Configurez l'autorisation en ajoutant un header :
   - Key: `Authorization`
   - Value: `Bearer ${CRON_SECRET}` (utilisez la même valeur que la variable d'environnement)

## Étape 5 : Initialiser la base de données

Une fois le projet déployé, vous devez initialiser les tables de la base de données.

### Option A : Via le terminal Bolt Cloud

1. Ouvrez le terminal dans le dashboard Bolt Cloud
2. Exécutez :
```bash
npx prisma db push
```

### Option B : Localement puis push

1. Clonez le projet localement
2. Configurez votre `.env` avec les mêmes variables
3. Exécutez :
```bash
npm install
npx prisma db push
```

## Étape 6 : Vérification du déploiement

1. Visitez l'URL de votre application : `https://votre-projet.bolt.cloud`
2. Créez un compte via `/register`
3. Connectez-vous et accédez au dashboard
4. Créez une requête de test
5. Exécutez-la manuellement pour vérifier que tout fonctionne

## Étape 7 : Test du cron quotidien

Pour tester le cron sans attendre 6h du matin :

1. Utilisez un outil comme Postman ou curl
2. Faites une requête GET vers : `https://votre-projet.bolt.cloud/api/cron/daily`
3. Ajoutez le header : `Authorization: Bearer VOTRE_CRON_SECRET`

Exemple avec curl :
```bash
curl -X GET https://votre-projet.bolt.cloud/api/cron/daily \
  -H "Authorization: Bearer votre_cron_secret"
```

Vous devriez recevoir une réponse JSON avec les résultats du traitement.

## Vérifications post-déploiement

✅ La page d'accueil redirige vers `/login`
✅ L'inscription fonctionne
✅ La connexion fonctionne
✅ Le dashboard affiche les statistiques
✅ Les requêtes peuvent être créées
✅ L'exécution manuelle fonctionne
✅ L'export CSV fonctionne
✅ Le cron quotidien est configuré

## Dépannage

### Erreur de connexion à la base de données

Vérifiez que :
- L'URL `DATABASE_URL` est correcte
- La base de données est bien créée sur Bolt Cloud
- Les tables ont été créées avec `npx prisma db push`

### Erreur INSEE API

Vérifiez que :
- Vos credentials `INSEE_CLIENT_ID` et `INSEE_CLIENT_SECRET` sont corrects
- Votre application INSEE est bien activée
- Vous avez souscrit aux bons endpoints (Sirene V3)

### Erreur Dropcontact API

Vérifiez que :
- Votre `DROPCONTACT_API_KEY` est valide
- Vous avez des crédits disponibles
- Votre compte Dropcontact est actif

### Erreur Resend API

Vérifiez que :
- Votre `RESEND_API_KEY` est valide
- Votre domaine d'envoi est vérifié
- Les adresses `EMAIL_FROM` et `EMAIL_REPLY` utilisent votre domaine vérifié

### Le cron ne s'exécute pas

Vérifiez que :
- Le cron est bien configuré dans les paramètres Bolt Cloud
- Le header `Authorization` est correct
- Le secret `CRON_SECRET` correspond

## Support

Pour toute question :
- Consultez les logs dans le dashboard Bolt Cloud
- Vérifiez la configuration des variables d'environnement
- Testez chaque API séparément pour isoler le problème

## Mise à jour de l'application

Pour déployer une nouvelle version :

```bash
git add .
git commit -m "Description des changements"
git push origin main
```

Le déploiement se fera automatiquement sur Bolt Cloud.
