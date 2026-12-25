# C64EMUL8R Web — Émulateur Commodore 64 & Studio de Débogage dans le Navigateur

## Introduction & Objectif

**C64EMUL8R Web** est un portage web complet (en **HTML + CSS + Modules ES JavaScript séparés**, sans aucun bundler ni dépendance serveur) de l'émulateur **C64EMUL8R**.

Son objectif est double :
1. **Offrir une émulation fidèle au cycle et à la ligne du Commodore 64** directement dans n'importe quel navigateur moderne : processeur **6510**, processeur vidéo **VIC-II** (PAL/NTSC, badlines, sprites, modes bitmap/multicolore), puce sonore **SID** (6581/8580, jusqu'à 2 SID), deux **CIA 6526**, lecteur de disquette **1541** complet (CPU 6502 dédié + bus IEC + GCR), extension mémoire **REU** (jusqu'à 16 Mo) et cartouches (`.crt` Normal, Action Replay, Final Cartridge III, Ocean, Magic Desk, EasyFlash, GMod2…).
2. **Fournir un atelier complet de développement et de rétro-ingénierie** : un débogueur matériel temps réel (pas-à-pas au cycle près, désassembleur, inspecteur VIC-II/SID/CIA/Sprites, moniteur compatible VICE) couplé à un IDE **EMUL8R BASIC & Assembleur 6510** capable de compiler et d'exécuter instantanément des programmes en code machine natif sur le C64.

---

## Aperçus du rendu dans le navigateur

| Écran principal + Débogueur (`MONPROG.PRG`) | EMUL8R BASIC (`40 Game: Star Patrol`) | Jeu cartouche (`Kung-Fu Master.crt`) + Débogueur |
| :---: | :---: | :---: |
| ![MONPROG et Débogueur](docs/img/01-monprog-debugger.png) | ![EMUL8R BASIC Star Patrol](docs/img/02-emul8r-basic-star-patrol.png) | ![Kung-Fu Master et Débogueur](docs/img/03-kungfu-master-debugger.png) |

---

## Lancement rapide

Les navigateurs bloquent les modules ES (`<script type="module">`) et `fetch()` sur le protocole `file://`. Démarrez un simple serveur HTTP statique dans le répertoire :

```bash
cd /home/alecren/Documents/oric/C64_EMUL8R_WEB
python3 -m http.server 8080
```

Ouvrez ensuite **http://127.0.0.1:8080** dans votre navigateur.

---

## Documentation détaillée par partie

- **[Guide de l'interface, des boutons et de la barre d'état](docs/interface-et-boutons.md)** — Explication détaillée de chaque icône de la barre d'outils, des menus et des indicateurs.
- **[Guide du Débogueur et du Moniteur](docs/debugger-et-moniteur.md)** — Pas-à-pas 6510, désassembleur, onglets VIC/Sprites/SID/CIA/1541/Breakpoints et commandes du moniteur VICE.
- **[Guide de l'éditeur EMUL8R BASIC et du Combobox](docs/emul8r-basic.md)** — Compilation en code machine, carte mémoire, exemples intégrés et utilisation du combobox `Tester un programme…`.

---

## Architecture du projet (fichiers séparés)

- [index.html](file:///home/alecren/Documents/oric/C64_EMUL8R_WEB/index.html) : structure HTML de l'application.
- [styles.css](file:///home/alecren/Documents/oric/C64_EMUL8R_WEB/styles.css) : feuille de style complète.
- [logo.svg](file:///home/alecren/Documents/oric/C64_EMUL8R_WEB/logo.svg) : logo de l'émulateur.
- `roms/` : ROMs C64 et 1541 issues de `vice/vice/data/` (`basic.bin`, `kernal.bin`, `chargen.bin`, `dos1541.bin`).
- `js/core/` : cœur d'émulation (`cpu.js`, `vic.js`, `sid.js`, `cia.js`, `drive1541.js`, `cartridge.js`, `reu.js`, `c64.js`, `disasm.js`, `monitor.js`, `loaders.js`, `ubasic/*.js`, etc.).
- `js/renderer/` : interface, vidéo, audio, entrées, débogueur (`ui/debugger.js`), éditeur (`ui/ubEditor.js`) et pont navigateur [webHost.js](file:///home/alecren/Documents/oric/C64_EMUL8R_WEB/js/renderer/webHost.js).
- `docs/` : documentation détaillée et captures d'écran (`docs/img/`).

---

## Vérification des jeux inclus (PRG vs CRT)

Les fichiers présents dans le répertoire ont été testés directement dans le cœur et dans le navigateur :

| Fichier | Format | Résultat |
| --- | --- | --- |
| [Kung-Fu Master.crt](file:///home/alecren/Documents/oric/C64_EMUL8R_WEB/Kung-Fu%20Master.crt) | Cartouche **Magic Desk (Type 19)** | **Fonctionne (démarrage instantané)** — écran titre animé en mode bitmap multicolore |
| [kung-fu master.prg](file:///home/alecren/Documents/oric/C64_EMUL8R_WEB/kung-fu%20master.prg) | PRG `$0801` (`SYS 2061`) | **Fonctionne aussi** — décompresse pendant ~4–5 s (utilisez `Warp` pour accélérer) puis lance le jeu |
| [MONPROG.PRG](file:///home/alecren/Documents/oric/C64_EMUL8R_WEB/MONPROG.PRG) | PRG `$0801` (`10 PRINT "HELLO"`) | **Fonctionne** — exécution immédiate sous BASIC V2 |
