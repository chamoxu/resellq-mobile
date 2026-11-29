# ResellQ mobile (iPhone)

La version téléphone de ResellQ, pour le terrain : **analyse photo par IA** (verdict ACHETER / NÉGOCIER / PASSER), **stock**, **achat rapide**, **vente**, **calculateur de rentabilité**, objectif du mois.
C'est une application web installable (PWA) : gratuite, sans App Store, sans compte Apple payant, sans Mac, sans serveur.

- Tes données restent **sur ton téléphone** (stockage interne de Safari). Ce dépôt ne contient que le code, jamais tes données.
- Elle marche **hors ligne** (brocante, vide-grenier, sous-sol sans réseau).
- Mêmes calculs que l'application PC (bénéfice net, réel/estimé, ROI, marge, prix d'achat max).
- Aucun mot de passe, aucun cookie de plateforme, aucune lecture des sites Vinted / Leboncoin / eBay.
- Seule exception au « tout sur le téléphone » : l'**analyse photo**, quand tu la lances, envoie ses photos à Anthropic (l'IA Claude) avec **ta** clé API. Ce dépôt ne contient aucune clé.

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

## 6. Analyse photo en brocante (IA en ligne)

Tu prends l'objet en photo, tu tapes le prix demandé, et l'app te donne le verdict : **🟢 ACHETER**, **🟠 NÉGOCIER** ou **🔴 PASSER**, avec le **prix d'achat maximum**, le bénéfice net estimé, le délai de vente et un message de négociation prêt à copier.

**Mise en route (une fois)**
1. Sur le PC, va sur **console.anthropic.com**, crée un compte, ajoute quelques euros de crédit dans **Billing** (tu peux y fixer une limite), puis **API Keys**, « Create Key ». C'est peut-être la même clé que celle de l'application PC.
2. Envoie-toi la clé sur l'iPhone (Notes, mail), puis dans ResellQ mobile : ⚙︎, **Analyse photo**, colle la clé, **Enregistrer**, puis **Tester la clé**. Efface ensuite le message qui contenait la clé.

**En brocante** : bouton **Analyser un objet en photo** (accueil) ou **+**. Jusqu'à 3 photos (vue d'ensemble, étiquette, défaut), le prix demandé, **Analyser**.

- L'IA identifie l'objet et estime les prix de revente ; **le verdict est calculé par l'application**, avec les mêmes règles que l'Analyste du PC (marge nette 30 %, bénéfice 15 €, ROI 25 %, délai 30 jours, modifiables dans ⚙︎).
- Les prix de l'IA sont des **estimations**, signalées comme telles, sauf quand elle s'appuie sur tes propres ventes proches (envoyées comme repères) ou sur des ventes trouvées en ligne (option « Recherche web »). Tu peux les corriger : le verdict se recalcule aussitôt.
- **Coût** : affiché avant chaque analyse (≈ 0,06 € avec Opus 5.5, ≈ 0,03 € avec Sonnet, moins de 0,01 € avec Haiku ; ≈ 0,18 € avec la recherche web). **Plafond mensuel** réglable (5 € par défaut) : au-delà, l'app refuse de lancer l'IA. Ce sont des estimations ; ton relevé exact est sur console.anthropic.com.
- **Sans réseau** : l'IA ne peut pas fonctionner, mais l'app s'ouvre et le verdict se calcule si tu saisis toi-même le prix de revente.
- **Confidentialité** : ta clé reste dans le stockage du téléphone (pas dans les sauvegardes, pas sur le PC, pas sur GitHub). Les photos sont réduites (1024 px) et envoyées uniquement à `api.anthropic.com`, uniquement quand tu touches « Analyser ».

## Mises à jour

Quand l'application est modifiée ici, l'iPhone récupère la nouvelle version tout seul : ouvre l'app avec du réseau, attends quelques secondes, ferme-la complètement (balaye-la vers le haut dans le sélecteur d'apps) puis rouvre-la. Le numéro de version est en bas de ⚙︎. Tes données ne sont pas touchées.

## Technique

HTML, CSS et JavaScript sans framework ni dépendance. `js/calc.js` reprend les règles de calcul de l'application PC, `js/store.js` stocke les mêmes tables que la base du PC dans IndexedDB et produit des sauvegardes au format du PC, `sw.js` met l'application en cache pour le hors ligne. `js/rules.js` est une copie de l'Analyste du PC (`server/analyst.js`), `js/ai.js` appelle Claude avec le SDK officiel Anthropic (`js/vendor/anthropic-sdk.js`, version 1.14.0 empaquetée, licence Apache 2.0 dans `js/vendor/`).

Tests : `node --test test/*.mjs` (règles et IA, sans réseau) et `node test/e2e.cjs` (parcours complet dans Chromium au format iPhone, API simulée ; nécessite Playwright). Police Inter (licence dans `fonts/`).
