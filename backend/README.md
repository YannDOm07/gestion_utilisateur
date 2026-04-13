# 🌿 API JDO Utilisateurs (Jardin des Oliviers)

Bienvenue sur le dépôt du Backend de gestion des utilisateurs pour l'événement **Jardin des Oliviers (JDO)**. Cette API RESTful est construite avec **NestJS** et **Prisma ORM**, en utilisant une base de données locale **SQLite**.

## 🚀 Liens Importants & Accès Rapides

- **Documentation Interactive (Swagger UI)** : [http://localhost:3000/api/docs](http://localhost:3000/api/docs)
  > *C'est ici que vous pouvez tester toutes les routes de l'API (Création, Importation Excel, Liste paginée, Modification, Soft Delete) avec une interface graphique pratique.*

- **Gestionnaire de Base de Données (Prisma Studio)** : `http://localhost:51212`
  > *Interface web graphique pour voir et manipuler directement les données de la base SQLite. Nécessite d'ouvrir un terminal et de lancer la commande `npx prisma studio`.*

## 🛠️ Technologies Utilisées

- **Framework** : [NestJS](https://nestjs.com/) (v11)
- **Base de données** : SQLite
- **ORM** : [Prisma](https://www.prisma.io/) (v7) avec l'adaptateur `libsql`
- **Sécurité** : `bcrypt` (Hachage irréversible des mots de passe)
- **Validation** : `class-validator` & `class-transformer` (Validation stricte via DTOs)
- **Fichiers Excel** : `xlsx` & `multer` pour l'importation de données en masse
- **Documentation** : `@nestjs/swagger`

## ⚙️ Installation et Configuration

1. **Installer les dépendances**
```bash
npm install
```

2. **Configuration de la Base de Données (.env)**
Assurez-vous de posséder un fichier `.env` à la racine (et non versionné sur Git) contenant la configuration système :
```env
DATABASE_URL="file:./dev.db"
ADMIN_EMAIL="admin@jdo.test"
ADMIN_PASSWORD="SuperAdmin123!"
```
*Note : Le compte administrateur (seeder) défini dans le `.env` est créé automatiquement au lancement de l'application si l'email n'existe pas déjà.*

## 🏃‍♂️ Démarrer l'application

```bash
# Démarrer le serveur HTTP Backend (Mode développement avec rechargement automatique)
npm run start:dev

# Dans un autre terminal : Lancer l'explorateur de base de données
npx prisma studio
```

## 📚 Fonctionnalités Principales (Features)

1. **Architecture Modulaire** : Logique séparée entre Contrôleurs (Routage HTTP) et Services (Règles de gestion métier).
2. **Importation ExceL en lot** : Route permettant d'importer une liste structurée d'utilisateurs via un fichier `.xlsx`, avec gestion des erreurs ligne par ligne et rapport final.
3. **Soft Delete & Unicité** : La suppression d'un utilisateur ne détruit pas la donnée physique (`deletedAt`), préservant l'historique financier et comptable. L'email est altéré pour libérer la contrainte d'unicité de la base de données.
4. **Pagination & Tri Optimisés** : La route de listing (`GET /users`) permet de filtrer par rôle, de paginer les requêtes (calculs `skip`/`take`) et de trier dynamiquement les résultats.
5. **Sécurité par Design** : Tous les mots de passe sont systématiquement hachés (`bcrypt`) lors de la création ou de la mise à jour. Les mots de passe hachés sont exclus de **toutes** les réponses API via déstructuration Javascript.
