# 🥁 Djembé Coach → Batterie

Coach rythmique interactif pour s'entraîner au djembé en vue de passer à la batterie.
Application web sans dépendance (HTML/CSS/JS + Web Audio API), sombre, responsive Mac et mobile.

## Fonctionnalités

- **Métronome précis** calé sur l'horloge `AudioContext` : 50–120 BPM, 4/4 et 6/8, noires / croches / doubles croches, accent sur le 1er temps.
- **Détection des frappes au micro** (AudioWorklet) : seuil, temps mort anti-résonance, distinction approximative Basse / Tonique-Claquée, mode « tempo uniquement ».
- **Assistants** : seuil automatique, apprentissage Basse/Tonique, calibration de latence sur 8 frappes avec rejet des valeurs aberrantes.
- **Piste défilante façon jeu de rythme** : PARFAIT (±30 ms), BIEN (±55 ms), TROP TÔT / TROP TARD avec l'écart en ms, tendance (tu presses / tu traînes).
- **5 exercices progressifs** djembé → batterie + mode libre. 8 mesures à ≥ 88 % → proposition de +5 BPM (jusqu'à 90).
- **Suivi** : meilleur score et BPM max par exercice, sauvegardés dans le navigateur.

## Utiliser en ligne

Ouvre la page GitHub Pages du dépôt, autorise le micro, **mets un casque**, puis calibre (seuil, Basse/Tonique, latence).

## Lancer en local

```bash
python3 -m http.server 8000
```

Puis ouvre http://localhost:8000 (le micro exige `localhost` ou HTTPS).

Raccourcis : **Espace** démarrer/arrêter · **F** basse · **J** tonique/claquée.

## Licence

[MIT](LICENSE) — libre d'utiliser, modifier et redistribuer.
