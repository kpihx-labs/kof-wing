# Vérification Chromium de l’arcade web

Exécution du 30 décembre 2026 sur Linux avec Chromium
**161.0.8219.4**, Ruffle WebAssembly **0.8.0** et le serveur statique en HTTP
sur la boucle locale. Le navigateur a chargé le paquet WASM depuis la même
origine. La fenêtre de preuve mesure 1440 × 900. Le rendu headless utilisait
SwiftShader. Le SWF a déclaré une scène de 660 × 485, 35 i/s, version SWF 12
et AVM1. Les 35 i/s sont la cadence déclarée, sans mesure de
performance.

SHA-256 du SWF local vérifié au démarrage
`d124733aecf3998fea353266a809b4d62bff0c154a82464510c7000578388334`.

## Parcours observé

| Vérification | Observation | Capture sous `work/proofs/` |
|---|---|---|
| Arcade FR | Sélecteur et bouton de lancement localisés | `00-arcade-fr.png` |
| Titre | Écran original Wing EX 1.0 après les avis de démarrage | `01-title-confirmed.png` |
| Menu | Mode 1P VS CPU et repli explicite vers la langue d’origine | `02-menu-fr-fallback.png` |
| Sélection | Grille active, Kyo choisi contre Kula | `03-character-select.png` |
| Combat | Round actif, chronomètre et barres de vie avant l’entrée clavier | `04-fight-idle.png` |
| Clavier en jeu | `D` + `W` fait sauter Kyo vers la droite. `F` est transmis à Ruffle sous la forme `KeyJ` | `05-fight-keyboard.png` |
| Persistance | `KeyF` et le bouton manette `b6` restent sélectionnés après rechargement | `06-remapping.png` |
| Aide | Attaques et séquences en français, avec les touches remappées | `07-moves.png` |
| Affichage | Plein écran actif et filtre CRT appliqué | `08-crt-fullscreen.png` |
| Tactile | Appui sur HP à 390 × 844, sortie `KeyJ` et relâchement, sans débordement horizontal | `09-touch-390.png` |

La vérification Chromium a également injecté un périphérique Gamepad API
simulé. Les pressions clavier remappée, manette simulée et tactile ont
chacune fourni une paire `keydown` / `keyup` pour `KeyJ` au lecteur
Ruffle. Les preuves couvrent un round interactif contre le CPU.
Les manettes physiques, le tactile sur téléphone et le LAN à deux PC
restent à valider.

Les captures contiennent des visuels de la copie locale. Elles restent
sous `work/proofs/`, ignorées par Git. Le navigateur et le serveur de
preuve ont été fermés en fin d’exécution.

## Références visuelles

Les visuels d’époque ont servi à caler le cadre de l’arcade sur le contenu
Flash. Les néons violets, les portraits et le HUD font partie de la surface
Ruffle d’origine. L’arcade utilise un cadre sombre, un indicateur vert et des
commandes en périphérie pour garder cette surface lisible. Les références
n’ont pas été intégrées aux fichiers web.

- Fiche d’époque et aperçu animé de la version 1.0, avec les commandes du
  jeu. [GamePost](https://ar.gamepost.com/games/kof_wing_ex_v1_0)
- Capture de la sélection dans une variante multijoueur de la version 1.0.
  [EasyGame](https://easygame.tw/g4400.html)
- Commandes menus et combat et contexte de sortie de la version 1.0.
  [GamesLOL](https://en.gameslol.net/king-of-fighters-wing-ex-1-0-517.html)
- API web du runtime WASM auto-hébergé.
  [Ruffle](https://ruffle.rs/js-docs/master/index.html)

- Exemples de séquences directionnelles avec poing ou pied, affichés avec le
  mapping courant dans le panneau de l’arcade.
  [Snokido](https://www.snokido.com/game/king-of-fighters-wing-ex)

## Ressources locales

Les listes externes `stage/list.txt` et `sound/list.txt` ont répondu depuis
`assets/`. Les ressources locales `Gym.swf`, `Moon.swf`, `Snow.swf` et
`data/skillList.swf` ont répondu en HTTP, mais leurs en-têtes ne
correspondent pas à un SWF standard. Le décor est noir dans les rounds
observés. Les combattants, les animations, les barres et le chronomètre
restent visibles. Le compagnon local a été refusé avec « Invalid SWF » lors
de l’exploration. L’arcade détecte désormais ce cas avant de lancer une
seconde instance Ruffle et affiche les attaques et séquences configurées.

Le jeu a demandé `Kyo.MP3`, tandis que la copie locale contient `Kyo.mp3`.
L’alias JSON résout cette différence de casse et la requête atteint le
fichier local. Le décodage et la restitution audio n’ont pas été validés.

## Langue embarquée

Le sélecteur était sur **Français**. La barre d’état signale que le SWF
d’origine a été chargé et que l’approbation du patch FR est absente.
Le français visible appartient à l’arcade (boutons, état, commandes et aide).
Les écrans anglais déjà présents dans le SWF sont des écrans d’origine.

Le dernier [audit FFDec](i18n-pipeline-audit.md) documente 241 réexports exacts
par langue, avec des validations humaine, de police, de mise en page et de
jeu encore ouvertes. Aucune candidate n’a été exécutée dans ce parcours.
La preuve de texte embarqué FR/EN reste en attente d’artefacts approuvés.

## Reproduire sur la copie locale

1. Préparer `assets/`, lancer `make web-runtime`, puis `make run`.
2. Dans Chromium, sélectionner **Français**, puis **Lancer le jeu**. Attendre
   le premier **OK** du jeu, puis l’expiration du décompte avant le second
   **OK**. En rendu logiciel, fermer l’avertissement d’accélération de Ruffle
   s’il apparaît.
3. Avec le preset, valider avec **J**. Choisir **1P VS CPU**, sélectionner le
   combattant, confirmer le mode de commandes et choisir **Start** pour
   atteindre le combat. Pour reproduire le remapping, affecter `KeyF` à
   **Poing fort · Clavier**, appliquer et utiliser **F** à la place de **J**.
4. Appuyer sur **D** et sur l’attaque configurée. Ouvrir **Coups et combos**
   pour inspecter les touches actives et les séquences directionnelles. Tester
   l’affichage CRT et plein écran depuis la barre de commandes.
