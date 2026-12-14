# Projet CAPI

Ce projet est une application web de planning poker, déveeloppée avec Vue.js, qui permet aux utilisateurs de réaliser un backlog pour n'importe quel projet. Il suffit d'importer un fichier JSON contenant les fonctionnalités du projet et de choisir une règle de planification (stricte ou majoritée absolue). L'application permet ensuite aux utilisateurs de voter sur la complexité des fonctionnalités et de générer un backlog final.

[![CI](https://github.com/barriefl/projet-capi/actions/workflows/ci.yml/badge.svg)](https://github.com/barriefl/projet-capi/actions/workflows/ci.yml)

## Prérequis

- Node.js 22.18+ ou 24.12+

## Installation

```bash
# Cloner le dépôt.
git clone https://github.com/barriefl/projet-capi.git

# Se déplacer dans le répertoire du projet.
cd projet-capi

# Installation des dépendances.
npm ci


# Lancer l'application.
npm run dev

# Lancer les tests.
npx vitest run
```

## Structure du backlog

```json
{
  "projet": "Bibliothèque en ligne",
  "fonctionnalites": [
    { "id": "F1", "titre": "Rechercher un livre par titre", "complexité": 5 },
    { "id": "F2", "titre": "Emprunter un livre disponible", "complexité": 13 },
    { "id": "F3", "titre": "Recevoir un rappel avant la date de retour", "complexité": null }
  ],
  "regle_choisie": "stricte"
}
```

## Règles de vote

- `stricte` : tous les joueurs doivent voter pour une seule et même valeur pour qu'elle soit retenue (si un joueur vote pour une valeur différente, on revote).
- `majorite_absolue` : unanimité exigée au tour 1, puis à partir du tour 2 une valeur
  qui obtient plus de 50 % des votes est retenue (sinon, on revote).

On choisit la règle dans le menu déroulant au démarrage. Si le JSON importé contient
déjà `regle_choisie`, c'est cette règle qui est appliquée.

Carte café : si tous les joueurs la jouent, la partie est mise en pause et on peut télécharger une sauvegarde.

## Documentation

La documentation TypeDoc est générée par la CI à chaque push ou pull request sur `main`. Pour y accéder, aller dans l'onglet **Actions** de github, cliquez sur le dernier run de la CI. Vous verrez en bas de la page un artefact à télécharger nommé `documentation` (.zip).

## Choix et limites
