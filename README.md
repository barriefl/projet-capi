# Projet CAPI

[![CI](https://github.com/barriefl/projet-capi/actions/workflows/ci.yml/badge.svg)](https://github.com/barriefl/projet-capi/actions/workflows/ci.yml)

## Installation

```bash
# Installation des dépendances.
npm install

# Lancer l'application.
npm run dev

# Lancer les tests.
npm run test:unit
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
