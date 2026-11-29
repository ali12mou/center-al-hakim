# Langues du site

Le sélecteur FR / EN / AR est partagé par le site et l’administration. Le choix est conservé dans le navigateur. L’arabe active le sens de lecture RTL, y compris la barre latérale administrative.

## Publications et formations

Les champs français existants restent la source. Dans les formulaires de contenu, ouvrir **Traductions du contenu**, puis saisir les versions **English** et **العربية**. Les versions sont enregistrées dans MongoDB sous `translations.en` et `translations.ar`. Les articles, formations, présentations et annonces utilisent les mêmes champs. Les médias, liens, identifiants, états techniques et données personnelles ne sont pas traduits.

Les textes et les libellés des liens du footer se traduisent dans **Paramètres du site → Traductions du contenu**. Les coordonnées et les destinations des liens restent communes.

Les endpoints publics `/api/courses`, `/api/pages`, `/api/centre` et `/api/content` acceptent `?lang=fr|en|ar`. Ils renvoient `Content-Language` et appliquent les variantes enregistrées sans modifier les documents sources. Les endpoints d’administration renvoient les documents originaux pour permettre leur édition.

Un champ sans traduction utilise le dictionnaire partagé lorsqu’une correspondance existe, sinon le texte français original. Les nouveaux textes éditoriaux ne sont pas traduits automatiquement par un service tiers : leurs versions doivent être renseignées dans l’administration. Les trois articles d’exemple disposent d’une traduction intégrale dans le dictionnaire.

## Interface

`data/languages.js` et `data/uiTranslations.js` centralisent les libellés FR / EN / AR. Ajouter les nouveaux libellés et leurs traductions dans ce dictionnaire. Le plugin Babel `Frondend/localized-ui-plugin.js` applique la traduction aux textes JSX et aux attributs descriptifs, en conservant les valeurs des formulaires et la structure React. `LocalizedText.jsx` permet aussi aux listes administratives de montrer les variantes des documents sans transformer les valeurs du formulaire d’édition.

Vérifications : `npm test`, `npm run build`, puis `node artifacts/review-localization.mjs` avec le serveur local lancé. Le contrôle navigateur couvre le blog en anglais et en arabe, le mobile, la persistance de la langue, l’administration RTL et l’enregistrement des traductions séparément du français.
