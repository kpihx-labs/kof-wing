# KOF Wing EX 1.0 — arcade web

L’arcade exécute le SWF original dans **Ruffle WebAssembly 0.8.0**. Il suffit
d’ouvrir la page dans un navigateur. Le navigateur charge le runtime et les
ressources depuis le serveur statique.

## Démarrer

Sur la machine qui sert la page, placez votre copie locale autorisée du jeu
sous `assets/`. Conservez les fichiers associés dans `assets/data/`,
`assets/stage/` et `assets/sound/` avec leurs noms et leur casse d’origine.
Le SWF principal attendu est `assets/kof-wing-ex-v1.0.swf` (110 581 643 octets).
Sa somme SHA-256 est vérifiée avant son chargement.

```text
d124733aecf3998fea353266a809b4d62bff0c154a82464510c7000578388334
```

```sh
python3 scripts/web-runtime.py
make web
```

Ouvrez l’URL affichée par `make web` et choisissez **Lancer le jeu**. Au premier
démarrage, confirmez les écrans d’information avec le bouton **OK** du jeu,
puis utilisez **J** pour valider avec le preset du joueur 1.
`python3 scripts/web-runtime.py` télécharge le paquet libre épinglé, contrôle le SHA-256 de
son archive et l’extrait dans `vendor/ruffle/`. Une fois le runtime et les
fichiers locaux en place, le serveur de développement fonctionne hors ligne.

Sur un hébergement HTTPS, la racine statique peut être un sous-répertoire.
Servez `index.html`, `web/` et le contenu du paquet `vendor/ruffle/`.
Attribuez le type MIME `application/wasm` aux fichiers WASM. Les ressources d’une copie
autorisée doivent être accessibles à la même origine, sur un hébergement privé
approprié. Publiez uniquement les fichiers explicitement prévus à cet effet,
et gardez `assets/` et `work/` hors d’un site public. Le navigateur doit
disposer de WebAssembly et d’un contexte sécurisé (HTTPS ou boucle locale).

## Commandes et affichage

- **Commandes** affiche les réglages des deux joueurs. Chaque action a une
  touche de sortie côté Flash et des entrées clavier et manette modifiables
  séparément. Le preset correspond aux réglages d’origine. Si vous modifiez
  les touches dans Flash, harmonisez les sorties de l’arcade.
- Les entrées acceptent des codes de position comme `KeyJ` et
  `ArrowUp`, des accords comme `ShiftLeft+KeyJ` et `b4+b0`, des boutons
  comme `b0` et des axes signés comme `a0-` ou `a0+`. Un accord actif
  prime sur ses entrées simples. Les ports manette (1 à 16), les zones mortes
  et la détection des conflits sont propres à la configuration. Appuyez sur
  un bouton après avoir branché la manette et relâchez les commandes.
- **Appliquer** persiste les réglages dans le stockage local du navigateur.
  **Vider les entrées** désactive les entrées clavier et manette du joueur
  choisi tout en gardant ses sorties tactiles. **Importer un JSON** prépare
  une configuration de commandes que vous pouvez examiner avant de
  l’appliquer. La section tactile permet de réaffecter ou désactiver chaque bouton et suit le même import/export JSON.
- **Tactile** affiche le pavé du joueur 1 et permet de tenir une direction
  et une attaque simultanément. **CRT** et **Plein écran** s’appliquent à
  l’arcade, avec les commandes et les dialogues à portée de main.
- **Coups et combos** suspend le combat et affiche les attaques et des
  séquences directionnelles avec votre mapping. Le compagnon local
  `data/skillList.swf` a été trouvé sans en-tête SWF standard. L’arcade
  signale son incompatibilité. Une copie autorisée et compatible peut être
  configurée dans `reference` avec son SHA-256.

## Langues et configuration

Choisissez **Français**, **English** ou **Original**. L’habillage change
immédiatement. **Relancer le jeu** applique la langue embarquée à la
prochaine session. Le mode Original utilise l’habillage anglais.

Le navigateur lit les manifestes générés par
[`scripts/i18n-pipeline.py`](scripts/i18n-pipeline.py). Il vérifie la langue et
le hash du SWF de base, l’approbation, les **241** textes et leur réexport exact,
les validations de police, de mise en page et de jeu, ainsi que le hash du SWF
publié. En l’absence d’un patch admissible, l’arcade indique le repli et charge
l’original vérifié. Les candidates du pipeline restent en recherche.

Les catalogues FR/EN de l’arcade sont utilisables. La traduction embarquée
reste bloquée par la revue humaine et les validations visuelles et en jeu.
L’[audit du pipeline](research/i18n-pipeline-audit.md) documente la couverture
et les écarts. Le [rapport Chromium](research/BROWSER_PROOF.md) indique ce qui
a été observé sur le SWF local.

[`web/config.json`](web/config.json) porte le titre, le ratio, le runtime, les
ressources et leurs empreintes, les langues, les presets, le tactile et les
références de coups. [`web/en.json`](web/en.json) et
[`web/fr.json`](web/fr.json) portent l’interface. Les chemins sont relatifs à
la racine de l’arcade. Les stages, sons et sauvegardes Flash restent sous le
contrat du jeu et de Ruffle. Les sauvegardes de Ruffle et les préférences de
l’arcade sont liées à l’origine du navigateur. Les réglages de l’arcade ne
contiennent aucun identifiant de manette, compte ni chemin personnel.

## Contrôles de livraison

`make check` lance les contrôles du navigateur sur données synthétiques, la
suite Rust historique et les tests du pipeline. Les SWF, archives locales,
exports FFDec et captures restent ignorés par Git. La recherche native et la
validation LAN à deux PC sont suivies séparément dans [TODO.md](TODO.md).

## Archive du lanceur natif 0.1.0

- `lan setup-host` générait une configuration Sunshine et un `apps.json` par
  profil. Le réglage `origin_web_ui_allowed = pc` réservait l’interface
  d’administration au PC hôte. Sous Linux, les `non-config state` étaient
  redirigés vers le profil et les AppImages démarraient avec
  `--appimage-extract-and-run`. Sous Windows, `portable.dat` regroupait les
  préférences, l’appairage et les caches près de l’exécutable.
- `lan host --transport sunshine` et `lan join --transport moonlight` utilisaient
  les versions épinglées et déduisaient `--multi-controller` des périphériques
  activés. `lan pair` exigeait la saisie manuelle d’un PIN à usage unique.
  Le contrat stipulait que « saved Moonlight preferences cannot silently change a session ».
- Ces essais couvraient la négociation et le transport. Le statut historique
  reste « not yet proof of full gameplay » en attendant le test
  « physical two-PC ».
