# Guide de l'interface, des boutons et de la barre d'état

Ce document explique le rôle de **chaque bouton, menu et indicateur** de **C64EMUL8R Web**.

![Interface principale avec MONPROG.PRG et Débogueur](img/01-monprog-debugger.png)

---

## 1. Barre d'outils supérieure (de gauche à droite)

### Zone gauche (Marque & Média)
- **Logo `C64 EMUL8R v0.4.54`** : identifie la version de l'émulateur.
- **`Open` (Ctrl+O)** : ouvre un menu déroulant pour charger et gérer vos médias :
  - *Autostart file…* : charge un `.prg`, `.crt`, `.d64`, `.g64`, `.t64`, `.tap`, `.sid`, `.zip` ou `.7z` et le lance automatiquement.
  - *Attach without starting…* : insère une disquette/cassette sans taper `LOAD`/`RUN`.
  - *Load REU image (.reu)…* / *Change REU image* : charge une image mémoire pour la carte d'extension **REU** (jusqu'à 16 Mo).
  - *Debug start PRGs* : saute directement au point d'entrée d'un PRG sans passer par la frappe BASIC `RUN`/`SYS`.
  - *Eject disk* / *Save disk image as…* : éjecte ou télécharge la disquette 1541 modifiée.
  - *Remove cartridge* : retire la cartouche (`.crt`) et redémarre le C64.
  - *Built-in demos* : démos intégrées (ex. `CU64D - 3D cube`).

### Contrôle d'exécution & Vitesse
- **⏸ / ▶ `Pause / resume` (`F9`)** : met l'émulation en pause (permet d'inspecter la mémoire/CPU) ou la relance.
- **↻ `Reset`** : réinitialisation à chaud du C64 (équivalent du bouton Reset matériel, conserve la RAM/cartouche).
- **⏻ `Reboot`** : redémarrage complet à froid (efface la RAM et relance le Kernal/BASIC).
- **⏩ `Warp mode`** : désactive la limitation à 50/60 Hz pour exécuter le C64 aussi vite que le navigateur le permet (pratique pour passer les chargements lents sur disquette 1541 ou les décompresseurs).
- **`1 MHz` (Vitesse CPU / Turbo)** : affiche et permet de changer la cadence CPU (1 MHz standard jusqu'à 48 MHz en mode turbo Ultimate 64).
- **⏪ `Rewind`** : rembobine l'émulation en arrière grâce aux instantanés automatiques conservés en mémoire (très utile pour rejouer un passage ou analyser un bug juste avant un crash).
- **📷 `Snapshots`** : menu de sauvegardes instantanées (*Quick Save / Quick Load* dans le navigateur, export/import de fichiers snapshot, capture d'écran PNG).
- **👾 `Sprites toggle`** : bascule l'affichage vidéo VIC-II entre :
  1. *Show everything* (normal : décor + sprites)
  2. *Hide sprites* (décor seul)
  3. *Sprites only* (sprites seuls — pratique pour extraire ou vérifier les sprites d'un jeu).
- **📋 `Type text from clipboard` (`Ctrl+Shift+V`)** : simule la frappe clavier du texte collé directement dans le C64 (ex. coller un listing BASIC V2).

### Développement & Matériel virtuel
- **`Ultimate`** : active/configure le mode **C64 Ultimate 64** (REU 16 Mo, registres turbo `$D030/$D031`, lecteur d'échantillons Ultimate Audio `$DF20–$DFFF`).
- **`</> EMUL8R Code` (`Ctrl+E`)** : ouvre ou ferme le panneau latéral de l'IDE intégré **EMUL8R BASIC & Assembleur 6510** (voir [emul8r-basic.md](emul8r-basic.md)).
- **`Tester un programme…` (Combobox)** : menu de sélection rapide pour tester immédiatement `MONPROG.PRG`, `Kung-Fu Master.crt`, `kung-fu master.prg`, `CU64D`, ou l'un des 44 exemples **EMUL8R BASIC**.

### Zone droite (Entrées, Débogueur & Affichage)
- **🕹️ `Keyboard joystick`** : affiche/masque l'indicateur visuel du joystick clavier à l'écran (`JOY 1` / `JOY 2` avec les touches directionnelles + `R-Ctrl` pour Feu) et permet d'activer les touches fléchées comme joystick.
- **`Input`** : menu de configuration des manettes (échange des ports `Ctrl+J`, choix des touches clavier *Keyset A/B*, manette USB/Gamepad, souris 1351).
- **`Debugger` (`F12`)** : ouvre ou ferme les panneaux complets du débogueur matériel et du moniteur (voir [debugger-et-moniteur.md](debugger-et-moniteur.md)).
- **☀ `Settings`** : ouvre les paramètres (modèle PAL/NTSC, puce sonore SID 6581/8580, filtre CRT/scanlines, taille REU, lecteur 1541 réel ou lecteur virtuel rapide).
- **⛶ `Full screen`** : passe en mode plein écran (et `Alt+Enter` masque toute l'interface autour de l'écran C64).

---

## 2. Barre d'état inférieure

- **`RUNNING` / `PAUSED` / `STOPPED`** : état actuel de l'émulateur (vert = en cours, jaune = en pause, rouge = arrêté).
- **Nom du média** : fichier chargé (ex. `PRG MONPROG.PRG`, `Cartridge KUNG-FU MASTER`).
- **`8: empty` / `8: Txx`** : état du lecteur de disquette 1541 (périphérique 8) ; la LED s'allume en vert/rouge lors des accès disque et affiche le numéro de piste (`T18`, etc.).
- **`J1: ... | J2: ...`** : périphériques mappés sur les ports Joystick 1 et 2 (`Ctrl+J` pour inverser Port 1 ↔ Port 2, indispensable car certains jeux C64 utilisent le Port 1 et d'autres le Port 2).
- **`100%`** : vitesse d'émulation en temps réel (en % du vrai C64).
- **`PAL · SID 6581`** : standard vidéo et modèle de puce audio actifs.
