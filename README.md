# ResellQ mobile (iPhone)

La version téléphone de ResellQ, pour le terrain : **analyse photo avec Claude** (verdict ACHETER / NÉGOCIER / PASSER), **stock**, **achat rapide**, **vente**, **calculateur de rentabilité**, objectif du mois.
C'est une application web installable (PWA) : gratuite, sans App Store, sans compte Apple payant, sans Mac, sans serveur.

- Tes données restent **sur ton téléphone** (stockage interne de Safari). Ce dépôt ne contient que le code, jamais tes données.
- Elle marche **hors ligne** (brocante, vide-grenier, sous-sol sans réseau).
- Mêmes calculs que l'application PC (bénéfice net, réel/estimé, ROI, marge, prix d'achat max).
- Aucun mot de passe, aucun cookie de plateforme, aucune lecture des sites Vinted / Leboncoin / eBay.
- Seule exception au « tout sur le téléphone » : l'**analyse photo**, quand tu la lances, envoie ses photos à Claude (par l'app Claude, ou par ta clé API si tu as choisi cette option). Ce dépôt ne contient aucune clé.

## 1. Mettre l'application en ligne (une seule fois, sur le PC)

1. Ouvre **https://github.com/chamoxu/resellq-mobile/settings/pages**
2. Dans **Build and deployment**, **Source** : choisis **Deploy from a branch**.
3. **Branch** : choisis **main**, dossier **/ (root)**, puis **Save**.
4. Attends 1 à 2 minutes et recharge la page : l'adresse s'affiche en haut, **https://chamoxu.github.io/resellq-mobile/**

## 2. L'installer sur l'iPhone

1. Sur l'iPhone, ouvre **Safari** (pas Chrome) et va sur **https://chamoxu.github.io/resellq-mobile/**
2. Touche le bouton **Partager** (le carré avec une flèche vers le haut, en bas de l'écran).
3. Fais défiler et touche **Sur l'écran d'accueil**, puis **Ajouter**.
4. Lance ResellQ depuis l'icône de l'écran d'accueil. Elle s'ouvre en plein écran, comme une vraie app.

Utilise toujours l'icône de l'écran d'accueil : l'app installée a son propre stockage, mieux protégé que celui d'un onglet Safari.

## 3. Récupérer ton stock du PC (première fois)

1. Sur le PC, dans ResellQ : **Import / Export**, puis **Télécharger la sauvegarde**. Un fichier `.json` est créé.
2. Envoie ce fichier sur l'iPhone : mail à toi-même, iCloud Drive, Google Drive, WhatsApp à toi-même…
3. Sur l'iPhone, si le fichier est dans un mail ou une messagerie : ouvre-le, touche **Partager**, puis **Enregistrer dans Fichiers**.
4. Dans ResellQ mobile : ⚙︎ (en haut à droite), **Importer une sauvegarde**, choisis le fichier, puis **Remplacer**.

## 4. Synchroniser au quotidien

**Du téléphone vers le PC** (après une journée d'achats et de ventes) :

1. Sur l'iPhone : ⚙︎, **Envoyer les nouveautés au PC**. Choisis où envoyer les fichiers (Mail, iCloud Drive…).
2. Touche **Marquer envoyés**.
3. Sur le PC : **Import / Export**, importe d'abord le fichier **…-1-articles.csv** (type « Articles »), puis **…-2-ventes.csv** (type « Ventes »). Les colonnes sont reconnues automatiquement et les doublons écartés.

**Du PC vers le téléphone** (après avoir travaillé sur le PC) : refais l'étape 3 ci-dessus. Fais-le **après** avoir envoyé les nouveautés du téléphone, sinon elles seraient effacées (l'app te prévient).

**Si tu travailles uniquement sur le téléphone** : ⚙︎, **Sauvegarde complète (JSON)**. Ce fichier se restaure aussi sur le PC (Import / Export, **Restaurer…**), mais il remplace tout ce qu'il y a sur le PC.

Limite à connaître : les nouveautés envoyées au PC sont les **nouveaux articles** et les **nouvelles ventes**. Si tu modifies sur le téléphone une vente déjà connue du PC (colis livré, paiement reçu…), refais ce changement sur le PC ; l'app te le signale.

## 5. Sauvegarder

Safari peut effacer les données d'un site ou d'une app web restée longtemps sans être ouverte. Pour ne rien perdre :

- ResellQ affiche un rappel quand ta dernière sauvegarde date de plus de 7 jours (réglable dans ⚙︎ : 3, 7, 14 ou 30 jours).
- Une sauvegarde, c'est **Envoyer les nouveautés au PC** ou **Sauvegarde complète**, enregistrée hors du téléphone (iCloud Drive, PC, mail).

## 6. Analyse photo en brocante (avec ton abonnement Claude)

Tu prends l'objet en photo, tu tapes le prix demandé, et tu obtiens le verdict : **🟢 ACHETER**, **🟠 NÉGOCIER** ou **🔴 PASSER**, avec le **prix d'achat maximum**, le bénéfice net, le délai de vente et une phrase de négociation.

**Avec l'app Claude (par défaut, sans coût en plus)** : il faut l'app Claude sur l'iPhone, connectée à ton compte.
1. Bouton **Analyser un objet en photo** (accueil) ou **+**. Jusqu'à 3 photos (vue d'ensemble, étiquette, défaut) et le prix demandé.
2. **Envoyer à Claude** : le menu Partager s'ouvre, choisis **Claude**. Les photos et la demande (avec tes règles et tes ventes proches) partent dans une nouvelle conversation. La demande est aussi copiée : si Claude ne reprend que les photos, colle-la.
3. Claude répond. Garde le doigt sur sa réponse, **Copier**.
4. Reviens dans ResellQ : **Coller la réponse de Claude**. ResellQ lit la dernière ligne « RESELLQ | … » et calcule lui-même le verdict, avec les mêmes règles que l'Analyste du PC (marge nette 30 %, bénéfice 15 €, ROI 25 %, délai 30 jours, modifiables dans ⚙︎). **Je l'achète** pré-remplit l'achat.

Les prix de revente sont ceux de Claude : sa réponse dit s'ils viennent de ventes réelles trouvées en ligne ou de ses connaissances. Tu peux les corriger, le verdict se recalcule. Sans réseau, Claude ne répond pas, mais le verdict se calcule si tu saisis toi-même le prix de revente.

**Option avancée : clé API (payante, facturée à part de l'abonnement)**. Dans ⚙︎, Analyse photo, « Option avancée ». Avec une clé Anthropic (console.anthropic.com), le bouton **Analyser avec ma clé API** fait tout dans ResellQ, sans passer par l'app Claude : ≈ 0,06 € l'analyse (Opus 5.5), coût affiché avant chaque analyse et plafond mensuel (5 € par défaut). La clé reste sur le téléphone (pas dans les sauvegardes, pas sur le PC, pas sur GitHub) ; les photos ne partent qu'à `api.anthropic.com`, quand tu touches le bouton.

## Mises à jour

Quand l'application est modifiée ici, l'iPhone récupère la nouvelle version tout seul : ouvre l'app avec du réseau, attends quelques secondes, ferme-la complètement (balaye-la vers le haut dans le sélecteur d'apps) puis rouvre-la. Le numéro de version est en bas de ⚙︎. Tes données ne sont pas touchées.

## Technique

HTML, CSS et JavaScript sans framework ni dépendance. `js/calc.js` reprend les règles de calcul de l'application PC, `js/store.js` stocke les mêmes tables que la base du PC dans IndexedDB et produit des sauvegardes au format du PC, `sw.js` met l'application en cache pour le hors ligne. `js/rules.js` est une copie de l'Analyste du PC (`server/analyst.js`), `js/claude-app.js` prépare la demande pour l'app Claude et lit sa réponse, `js/ai.js` appelle Claude (option clé API) avec le SDK officiel Anthropic (`js/vendor/anthropic-sdk.js`, version 1.14.0 empaquetée, licence Apache 2.0 dans `js/vendor/`).

Tests : `node --test test/*.mjs` (règles et IA, sans réseau) et `node test/e2e.cjs` (parcours complet dans Chromium au format iPhone, API simulée ; nécessite Playwright). Police Inter (licence dans `fonts/`).
