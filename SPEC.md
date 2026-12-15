# SPEC.md - ctrl.app

Ce que l'app fait, écran par écran. Source : dossier intermédiaire du grand projet.

## Concept

Un CRM pour musiciens qui accompagne chaque artiste selon son niveau, de la maquette au morceau publié.

Trois piliers :
- **Accompagner** : un parcours adapté au niveau et aux objectifs, généré à l'inscription.
- **Organiser** : maquettes, versions, notes et tâches au même endroit, avec un whiteboard pour réfléchir.
- **Diffuser** : calendrier de sortie, réseau, envoi par mail, stats des comptes connectés.

Cible : artistes (chant, rap), beatmakers, ou les deux, indépendants et émergents.

## Navigation

Barre latérale : Accueil, Musique, Sorties, Réseau, Boards, + Réglages en bas.

Partout dans l'app :
- Un bouton **Capturer** pour noter une idée sans chercher où la ranger : mémo vocal (enregistré dans le navigateur), note ou tâche.
- Une **recherche globale** (raccourci ⌘K) sur morceaux, contacts, tâches et boards.

## 0. Onboarding (premier lancement)

Questionnaire en 4 étapes, puis génération du parcours.

1. **Profil** - Tu fais quoi ? Artiste (je chante, je rappe) · Beatmaker (je produis) · Les deux (je fais tout). + nom d'artiste.
2. **État des lieux** - Où en es-tu ?
   - Sons en stock : combien de morceaux ou de prods
   - Déjà publié : nulle part · SoundCloud, YouTube · streaming
   - Distributeur : oui · non · je ne sais pas
   - Réseaux sociaux : plateformes et abonnés (saisie manuelle)
3. **Objectifs** (plusieurs choix) - Sortir mes sons sur les plateformes · Faire grandir mes réseaux · Sortir plus régulièrement · Développer mon réseau
4. **Connexions** (facultatif, modifiable plus tard) - Gmail, Instagram, TikTok, Spotify for Artists (disponible après une première sortie). Simulées pour l'instant.
5. **Garde ta progression** (facultatif) - l’artiste entre son mail, reçoit un code à 6 chiffres et le tape : son parcours est sauvegardé et synchronisé entre ses appareils. Lien « Continuer sans compte » bien visible (au stand, le jury passe directement). Arrive avec les comptes (Supabase) ; d’ici là, l’étape n’est pas affichée.

Résultat : un niveau et un parcours personnalisé, qui évoluent avec l'artiste.

## Parcours

Même structure pour tous (étapes numérotées), contenu différent selon les réponses. Généré par des règles simples à partir des réponses, pas par une IA.

**Cas A - débutant** (jamais publié en streaming) :
1. Choisir le son à sortir
2. Finaliser le mix et le master
3. Créer la cover
4. Choisir un distributeur
5. Renseigner les métadonnées
6. Fixer la date de sortie
7. Planifier le contenu réseaux
8. Publier et suivre les stats

**Cas B - publie déjà** : on saute « Choisir un distributeur » et « Renseigner les métadonnées » comme étapes d'apprentissage. Le parcours se concentre sur :
1. Sortir à un rythme régulier
2. Proposer ses morceaux aux playlists
3. Suivre les stats après chaque sortie
4. Développer son réseau : collabs, envois

**Adapté à toutes les réponses** (règles dans `src/features/parcours/regles.ts`) :
- Aucun son en stock : « Finir une première maquette » (cas A) ou « Préparer ton prochain son » (cas B) en premier.
- Beatmaker : « Envoyer tes prods à des artistes », juste après le mix (cas A) ou en deuxième (cas B). « Les deux » + objectif réseau : en fin de parcours. Titre « Sortir ta première prod ».
- Déjà sur SoundCloud ou YouTube : titre « Passer au streaming ».
- Aucun réseau : « Choisir un réseau pour parler de tes sons » remplace « Planifier le contenu réseaux ».
- Objectifs : faire grandir ses réseaux ajoute « Poster chaque semaine » ; sortir régulièrement ajoute « Sortir à un rythme régulier » ; développer son réseau ajoute « Développer son réseau ».
- Distributeur déjà choisi : l’étape est validée d’office.
- Chaque étape ajoutée par une réponse affiche pourquoi (« Tu es beatmaker… »), sur l’écran de fin du questionnaire et sur l’étape en cours.

**Validation automatique** (`src/features/parcours/auto.ts`) : l’app constate ce que l’artiste a fait et valide l’étape (son importé, son choisi, version finale validée, cover importée, checklist de sortie, date fixée, posts planifiés, statut Sorti, prods envoyées, trois contacts, deux sorties datées). Un message l’annonce ; l’étape affiche ce qui l’a validée (« Cover importée »). L’app ne dévalide jamais, et ne revalide pas une étape rouverte à la main. L’étape en cours dit ce qui la validera.

Chaque étape = une explication courte + un bouton vers l'action concernée dans l'app. Exemple étape « Choisir un distributeur » : « C'est quoi un distributeur ? » en 2-3 phrases, puis lien vers la checklist de sortie du morceau.
Le niveau évolue quand une étape est validée. Progression visible, jamais de note sur la créativité.

Le contenu exact des explications reste à rédiger : prévoir les textes dans un fichier séparé (`src/content/parcours.ts`) pour qu'ils soient faciles à modifier.

### Dates objectifs

- Chaque étape peut avoir une **date objectif**, fixée en un clic (calendrier du navigateur), modifiable ou retirée
- « Planifier mes étapes » : une date pour chaque étape à faire, à partir d’aujourd’hui, au rythme choisi (3 jours, 1 semaine, 2 semaines)
- L’objectif de l’étape en cours s’affiche sur l’Accueil avec un compte à rebours (« dans 7 jours »), dans « Cette semaine » s’il approche, et dans le calendrier
- Date passée : « Prévu le … · Choisir une nouvelle date ». Jamais de reproche

## 1. Accueil

- Date du jour + « Bonjour <nom> »
- **Ton parcours** : étape en cours (ex. « 02 /08 Finaliser le mix »), morceau concerné, action suivante, bouton « Voir le parcours »
- **Cette semaine** : tâches à venir, triées par date
- **En cours** : morceaux en cours avec statut et dernière modification, « Tout voir »
- **Stats** : comptes connectés (Instagram, TikTok, Spotify). Sans connexion : état vide qui invite à connecter. Spotify for Artists : « disponible après ta première sortie »

Tous les blocs ont un état vide propre (app vierge au départ).

## 2. Musique

- **Librairie** (façon Untitled) : dossiers, projets et singles dans une seule liste, du plus récent au plus ancien. Un seul bouton « + Ajouter » : Nouveau single (import audio), Nouveau projet, Nouveau dossier. Glisser des sons sur la page les importe ; glisser une ligne sur un dossier l’y range
- **Statuts** : Idée, Maquette, Finition, Prêt, Sorti. Discrets : pastille + menu déroulant
- **Analyse du son** à l’import : forme d’onde, BPM et tonalité détectés automatiquement (corrigeables, avec ×2 / ÷2 pour le BPM)
- **Lecteur** : une barre de lecture en bas de l’écran (précédent, lecture, suivant, forme d’onde, aléatoire, boucle, volume), un seul son à la fois
- **Fiche morceau** : le son (forme d’onde) et ses versions à gauche, un espace de notes à droite. « Détails » : cover, paroles, BPM, tonalité, supprimer
- **Partager un morceau** (comme Untitled) : un lien d’écoute public, ouvert sans compte (page avec cover, forme d’onde, téléchargement si autorisé). Nouveau lien, rendre privé, copier, partager. Nécessite un compte (le son doit être en ligne). Sans compte : exporter le fichier
- **Projets** : EP, album, mixtape, tracklist (liste ordonnée). On y importe les sons depuis l’ordinateur (bouton centré sous la tracklist, ou glisser-déposer) ; ils restent rangés dans le projet, sans apparaître en plus comme singles. Un morceau de la librairie peut aussi être ajouté à un projet. Une tracklist créée sur un board est un projet de la librairie

## 3. Sorties

- **Calendrier** : sorties, posts réseaux planifiés et événements (studio, concert…) ajoutés avec le bouton +
- **Checklist de sortie** par morceau, adaptée au niveau (cover, mix/master, distributeur, métadonnées, date, contenus réseaux)
- **Métadonnées** : titre, artistes, crédits, cover, ISRC, genre
- **Distribution** : à terme depuis l'app. Pour l'instant : écran « bientôt », pas de fausse fonctionnalité

Règle : le suivi porte sur les étapes de publication, jamais sur la qualité artistique.

## 4. Réseau (CRM)

- **Contacts** : artistes, beatmakers, ingé son, graphistes, pros. Rôle, liens, notes, morceaux échangés
- **Envoi** : composer un mail (prods, maquettes, liens) depuis l'app. Gmail simulé pour l'instant : l'envoi est enregistré dans l'historique avec la mention « simulé »
- **Suivi des envois** : envoyé, ouvert, relance (relance = rappel en tâche)
- **Modèles de mails** selon le profil (beatmaker qui envoie un pack, artiste qui cherche des prods ou une collab)

## 5. Boards

- L’onglet ouvre directement un board (le dernier ouvert ; « Mon board » est créé au premier passage). Les autres boards se choisissent dans le menu du titre
- **Whiteboard** infini avec grille de points : zones, blocs, liens entre blocs, zoom (−, %, +)
- Types de blocs : note, tâche, tracklist (liste de morceaux à écouter, numérotée), zone
- **Nœuds liés** : un morceau, un contact ou une tâche posé sur un board est le même objet que dans les autres onglets. Modifié à un endroit, il l'est partout
- **Partage** d'un board ou d'une zone par lien : plus tard (nécessite le backend), prévoir l'emplacement du bouton seulement
- Reprendre ce qui est utile du prototype `axelduvernay/ctrl.app`

## Partout

- **Téléphone** : la même app, adaptée. Onglets en bas, fenêtres en feuille du bas, lecteur compact, board au doigt (glisser, pincer). Installable sur l’écran d’accueil

- **Bouton +** en haut à droite de chaque écran : une tâche, un événement, un contact, une note (posée sur le board), un morceau (import audio), un mémo vocal (rangé dans Musique, statut Idée)
- **Retour** : bouton ← à côté du fil d’Ariane sur les écrans de détail
- Recherche ⌘K

## 6. Réglages

- Profil et niveau : refaire le questionnaire
- Comptes connectés : Gmail, Instagram, TikTok, Spotify (simulés)
- Mode d'affichage : sombre ou clair
- Compte et synchronisation : connexion par mail (code à 6 chiffres) et synchro entre appareils via Supabase. Sans compte, export et import des données en fichier
- **Réinitialiser l'app** (efface tout, retour à l'onboarding). Utile au stand entre deux visiteurs
- Numéro de version (commit publié et date), pour vérifier qu’on a la dernière mise en ligne

## Hors périmètre pour l'instant

- Vraies API Gmail, Instagram, TikTok, Spotify
- Distribution réelle
- Version mobile (desktop d'abord, mais garder une mise en page qui ne casse pas)
- Offre premium (collaboration, accompagnement personnalisé)
