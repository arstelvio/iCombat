# ⚔️ Choc des Légendes — version iPhone

Jeu de combat **en 2D aux graphismes 3D** : 23 combattants, 10 arènes, mode Histoire, Arcade, Survie, Entraînement.
Cette version se joue **sans installation** : pas d'App Store, pas de Mac, pas de compte Apple,
pas de limite de 7 jours.

## ▶️ Jouer

**https://arstelvio.github.io/iCombat/**

## 🆕 Trois nouveaux combattants

Jouables tout de suite, sans rien débloquer :

- **🤖 Cobalt** — un inventeur dans une armure volante bleu nuit : rayons d'énergie tirés des gants, réacteurs
  dans les bottes, mini-missiles et, en Ultime, le Rayon du Cœur.
- **🕷️ Mygale** — une trapéziste-araignée : boules de toile, balancier au bout d'un fil et filet géant qui
  emprisonne l'adversaire dans un cocon avant de le ramener jusqu'à elle.
- **🧪 Einstein** — le célèbre savant se bat à la craie : la formule E = mc², une horloge qui ralentit le temps,
  une pluie de formules et, en Ultime, la Vitesse de la Lumière.

Ils rejoignent les invités précédents, **🎩 Napoléon**, **🌩️ Zeus** et **🩸 Rouge Immortel**. Les 23 combattants
sont maintenant tous à égalité : dans les simulations (l'ordinateur contre lui-même), chacun gagne environ un
combat sur deux.

## 🌐 Nouveau : jouer en ligne

Deux joueurs, chacun sur son téléphone, même loin l'un de l'autre (il faut Internet sur les deux) :

1. Menu principal → **🌐 EN LIGNE** → **CRÉER UNE SALLE** : un code de 5 caractères s'affiche.
   **📤 Envoyer le code** l'envoie par message, avec un lien qui ouvre le jeu au bon endroit.
2. L'ami choisit **🌐 EN LIGNE** → **REJOINDRE** et tape le code (ou touche le lien).
3. Dans la **salle d'attente**, chacun choisit son combattant (même son héros) et touche **✅ JE SUIS PRÊT !**
4. Le combat commence ; chacun se voit à gauche de son écran. À la fin : **🔁 Revanche !**

Les deux téléphones doivent avoir la même version du jeu (ouvrez-le avec Internet et revenez à l'écran titre
pour installer une mise à jour). Ça marche en Wi-Fi comme en 4G, même sur deux réseaux différents : la salle
indique « Connexion directe » ou « Connexion par relais ».

## 🧊 Des combats en 2D dans un décor en 3D

- **Arènes et combattants en 3D**, style dessin animé, avec une caméra de côté qui plonge en gros plan pour
  les attaques Ultimes.
- **On se déplace en 2D** avec le joystick : à gauche et à droite pour avancer ou reculer, vers le haut pour
  sauter (il y a aussi un bouton **SAUT**), vers le bas pour s'accroupir.
- **Deux gardes** : debout avec GARDE, c'est la **garde haute** ; joystick vers le bas + GARDE, c'est la
  **garde basse**, qui arrête les coups bas et les balayettes.
- Le joystick change aussi tes coups : vers le haut + LOURD = lanceur, vers le bas + LOURD = balayette…
- L'**École du Maître** t'apprend tout ça en 10 leçons.

## 🌟 Pour les jeunes héros

- **🦸 Mon héros** : crée ton combattant (pouvoir Ki, Magie, Ninja ou Lame, coiffure, couleurs, aura) et invente le nom de ton attaque ultime.
- **🎓 École du Maître** : Maître Shen t'apprend à jouer, leçon par leçon, à voix haute.
- **⚡ Charge ton aura** en maintenant ULTRA, jusqu'à 3 barres, puis lance ton Ultime.
- **🔥 Éveil du héros** : presque K.O., ton héros se relève plus fort, une fois par manche.
- **🗣️ Voix** : histoire lue à voix haute, attaques criées. **💥 BAM ! POW !** sur les gros coups.
- **⭐ Coup de pouce** après une défaite, **coups spéciaux faciles**, **niveaux et titres**.

## 📲 Mettre le jeu sur l'écran d'accueil de l'iPhone

1. Ouvrez le lien ci-dessus dans **Safari**.
2. Touchez **Partager** (ou le menu **•••** puis **Partager**), puis **Sur l'écran d'accueil** → **Ajouter**.
   Si une option « app web » apparaît, laissez-la activée.
3. Lancez le jeu depuis sa nouvelle icône, **une première fois avec Internet** : il s'enregistre en entier sur
   l'iPhone (message « Prêt à jouer hors ligne »).

Le jeu a alors son icône, s'ouvre en plein écran, en paysage, et fonctionne **hors ligne**.

### Bon à savoir
- **Sauvegardes** : celles de l'icône sont séparées de celles de Safari, jouez depuis l'icône.
  Supprimer l'icône efface ses sauvegardes.
- **Pas de son ?** Désactivez le mode silencieux de l'iPhone.
- **Pas de voix ?** Vérifiez l'option *Voix* dans les réglages du jeu et le volume de l'iPhone.
- **L'écran reste en portrait ?** Ouvrez le Centre de contrôle et désactivez le verrouillage de la rotation.
- **Jouer tous les combattants sans finir l'Histoire** : **Options → 🔓 Tout débloquer (hors Histoire)**.
  Tous les combattants (et les arènes, si on le souhaite) deviennent jouables en Combat, Arcade, Survie et
  Entraînement ; l'Histoire, la boutique et les succès ne changent pas.
- **Mises à jour** : quand une nouvelle version est en ligne, le jeu la télécharge tout seul (avec Internet)
  et l'applique la prochaine fois que vous revenez sur l'écran titre.
- Fonctionne aussi sur iPad, Android (Chrome → « Ajouter à l'écran d'accueil ») et ordinateur.
- Manettes Bluetooth reconnues.

## 🛠️ Ce dépôt

Ce dépôt contient uniquement la version web du jeu, **générée automatiquement** depuis le dépôt du jeu
(`tools/build-web.js`) : ne modifiez pas ces fichiers ici, ils seraient remplacés à la prochaine publication.
Le site est servi par **GitHub Pages**.

Pour activer GitHub Pages (une seule fois) : **Settings → Pages → Build and deployment →
Source : Deploy from a branch**, choisissez la branche du dépôt et le dossier **/ (root)**, puis **Save**.
Le lien fonctionne une à deux minutes plus tard.

Polices : Bangers et Russo One, sous licence SIL Open Font License (voir `fonts/`).
Rendu 3D : [three.js](https://threejs.org), licence MIT (voir `lib/LICENSE-three.txt`).
Jeu en ligne : relais public de messages (MQTT : EMQX, HiveMQ ou Mosquitto), avec des messages chiffrés par une clé
tirée du code de la salle ; liaison directe entre les téléphones quand c'est possible, avec
[PeerJS](https://peerjs.com), licence MIT (voir `lib/LICENSE-peerjs.txt`).
