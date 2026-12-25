# Guide du Débogueur et du Moniteur

Le débogueur s'ouvre via le bouton **`Debugger`** (en haut à droite) ou la touche **`F12`**. Il transforme l'émulateur en véritable analyseur matériel temps réel du Commodore 64.

![Kung-Fu Master avec le Débogueur ouvert](img/03-kungfu-master-debugger.png)

---

## 1. Panneau `6510 CPU` (en haut à droite)

### Boutons d'exécution pas-à-pas
De gauche à droite dans l'en-tête de `6510 CPU` :
- **▶ `Run / Pause` (`F9`)** : reprend ou suspend l'exécution du CPU.
- **⏯ `Step Into` (`F11`)** : exécute **une seule instruction** 6510 (entre dans les sous-programmes `JSR`).
- **↷ `Step Over` (`F10`)** : exécute une instruction, mais si c'est un `JSR`, exécute tout le sous-programme d'un coup jusqu'au `RTS`.
- **⤒ `Step Out` (`Shift+F11`)** : continue jusqu'à sortir du sous-programme courant (`RTS`).
- **→ `Run to cursor`** : exécute jusqu'à la ligne sélectionnée dans le désassembleur.
- **▢ `Next frame`** : avance exactement d'une image vidéo complète (~20 ms en PAL).
- **⌖ `Next raster line`** : avance exactement d'une ligne de balayage vidéo (63 cycles en PAL).
- **`1cy`** : avance d'**un seul cycle d'horloge** (~1 µs), permettant d'observer le comportement exact du bus et du VIC-II cycle par cycle.

### Registres affichés
- **`A`, `X`, `Y`, `SP`, `PC`** : accumulateur, registres d'index, pointeur de pile et compteur ordinal (en hexadécimal).
- **`$00` / `$01`** : port de direction et registre de pagination mémoire du 6510 (ex. `$01 = $37` en configuration standard BASIC + Kernal + I/O).
- **`N V - B D I Z C`** : drapeaux d'état du processeur (Négatif, Overflow, Break, Décimal, Interruption masquée, Zéro, Retenue).
- **`raster` / `cycle` / `frame` / `clk`** : ligne raster courante, cycle dans la ligne, numéro de trame et compteur total de cycles horloge.
- **`IRQ` / `NMI`** : source d'interruption active (`VIC`, `CIA1`, `CIA2`).

---

## 2. Panneau `DISASSEMBLY`

- Affiche le code machine désassemblé autour du `PC` (ou d'une adresse saisie dans `ADDR` + **`Go to`**).
- **`follow PC`** : suit automatiquement le compteur ordinal lors du pas-à-pas.
- **`Labels`** : affiche les noms symboliques (routines Kernal/BASIC, ou labels générés par **EMUL8R BASIC**).
- **`Expand`** : agrandit la vue de désassemblage.
- Cliquer sur une ligne dans la marge pose/enlève un **point d'arrêt (breakpoint)** d'exécution.

---

## 3. Onglets Matériels (colonne de droite)

- **`VIC`** : état complet du processeur vidéo VIC-II (mode graphique actif ex. *Standard text* ou *Multicolor bitmap*, banque mémoire `$0000/$4000/$8000/$C000`, adresse écran, jeu de caractères, registres `$D011/$D016/$D018`, palette des couleurs, badlines, collisions). Permet aussi d'éditer la palette ou de poser un breakpoint sur une ligne raster (`LINE`).
- **`Sprites`** : inspecteur visuel en direct des **8 sprites matériels** (position X/Y, pointeur, couleur, taille double, priorité, activation).
- **`Graphics`** : visualisation de la RAM écran / bitmap / caractères.
- **`SID`** : état des **3 voix audio** (fréquence, forme d'onde TRI/SAW/PUL/NOI, largeur d'impulsion, enveloppe ADSR, filtre), avec oscilloscope en direct, bouton **mute** par voix et export **`.WAV` / `.SID`**.
- **`CIA`** : timers A/B, registres d'interruption et matrice clavier/joystick des deux circuits **CIA 6526** (`$DC00` et `$DD00`).
- **`1541 & I/O`** : état du lecteur de disquette 1541 (CPU 6502 dédié, piste courante, moteur, lignes du bus IEC `ATN/CLK/DATA`).
- **`Breakpoints`** : gestion des points d'arrêt d'exécution, de lecture (`R`) ou d'écriture (`W`) mémoire, et points d'arrêt sur ligne raster.

---

## 4. Panneau inférieur (`Monitor` et outils mémoire)

- **`Monitor`** : console interactive compatible avec le moniteur de **VICE**. Tapez `help` pour voir toutes les commandes (`d` désassembler, `m` afficher la mémoire, `r` registres, `g` exécuter, `break` / `watch`, `load` / `save`, etc.).
- **`Memory`** : éditeur/inspecteur hexadécimal et ASCII de toute la RAM/ROM/I/O du C64 (64 Ko) en direct.
- **`Watch`** : suivi d'adresses ou de variables en temps réel (et recherche d'adresses mémoire type « Cheat / RAM search »).
- **`Memory map`** : carte graphique d'utilisation des 64 Ko (permet de voir où le programme lit, écrit et exécute du code).
- **`CPU history`** : historique des dernières instructions exécutées avant une pause ou un breakpoint.
- **`Notes`** : bloc-notes persistant associé au programme.
