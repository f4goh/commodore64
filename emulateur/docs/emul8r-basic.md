# Guide de l'éditeur EMUL8R BASIC & du Combobox de test

En cliquant sur **`</> EMUL8R Code`** (`Ctrl+E`) ou en choisissant un programme **EMUL8R BASIC** dans le combobox **`Tester un programme…`**, vous ouvrez l'environnement de développement intégré du C64.

![EMUL8R BASIC exécutant Star Patrol](img/02-emul8r-basic-star-patrol.png)

---

## 1. Qu'est-ce que EMUL8R BASIC ?

**EMUL8R BASIC** est un langage structuré moderne (avec procédures, boucles nommées, définitions visuelles de sprites en ASCII, blocs d'assembleur 6510 intégrés) qui se **compile directement en code machine 6510 natif** (`.prg`) dans votre navigateur, puis l'injecte et l'exécute instantanément sur le C64 émulé.

---

## 2. Boutons de l'éditeur

- **`▶ Run` (`Ctrl+Enter` ou `F5`)** : compile le code source en code machine 6510 et le lance immédiatement sur le C64.
- **`Run on Ultimate`** : *(réservé à la version Desktop avec un C64 Ultimate sur le réseau local)*.
- **`New`** : crée un nouveau script vierge.
- **`Open`** / **`Save`** : ouvre un fichier `.ub` / `.asm` local ou télécharge le programme.
- **`Examples`** : menu contenant les **44 exemples progressifs** (du simple `01 Hello` jusqu'aux effets raster, plasma, lecteur d'échantillons et au jeu complet `40 Game: Star Patrol`).
- **`? Reference`** : ouvre l'aide intégrée complète sur la syntaxe du langage, les commandes graphiques/sonores et la mémoire C64.
- **`Machine code`** : affiche le code machine 6510 et l'assembleur générés pour la ligne courante (idéal pour apprendre l'assembleur C64).
- **`To do`** : liste de tâches intégrée pour vos projets.
- **`Full size`** : agrandit l'éditeur sur toute la largeur.

### Barre inférieure de l'éditeur
- **Carte mémoire visuelle** : barre colorée indiquant l'occupation exacte en RAM (code, sprites, variables, mémoire libre sous `$A000` et en `$C000`).
- **Diagnostic en direct** : affiche `No problems · XXXX bytes of machine code` ou la ligne exacte en cas d'erreur de syntaxe.
- **Points d'arrêt dans la marge** : cliquer sur un numéro de ligne dans l'éditeur pose un breakpoint directement sur la ligne EMUL8R BASIC correspondante !

---

## 3. Combobox « Tester un programme… »

Situé dans la barre d'outils principale, il permet de tester en un clic :
1. **Programmes inclus (PRG / CRT)** :
   - `MONPROG.PRG` (`10 PRINT "HELLO"`)
   - `Kung-Fu Master (.crt - Cartouche)`
   - `Kung-Fu Master (.prg)`
   - `CU64D - 3D Cube (Démo 48 MHz)`
2. **EMUL8R BASIC (Éditeur + Run)** : ouvre le panneau éditeur, charge l'exemple sélectionné, le compile et l'exécute automatiquement (essayez par exemple `31 - Debugging`, `40 - Game: Star Patrol`, ou `41 - Plasma`).
