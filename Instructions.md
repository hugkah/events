Instructions :

1.  **Installer `react-native-webview` :**
    Exécutez la commande suivante dans votre terminal à la racine de votre projet React Native :
    ```bash
    npm install react-native-webview --legacy-peer-deps
    ```
    *(Note : L'option `--legacy-peer-deps` a été utilisée pour contourner un conflit de dépendances.)*

2.  **Placer le fichier HTML pour Android :**
    Créez un dossier `assets` s'il n'existe pas déjà, et placez le fichier `map.html` que j'ai créé pour vous dans le répertoire :
    ```
    android/app/src/main/assets/map.html
    ```
    Après avoir placé le fichier, il est souvent recommandé de reconstruire votre projet Android pour vous assurer que les assets sont correctement inclus :
    ```bash
    cd android && ./gradlew clean && ./gradlew build && cd ..
    ```

3.  **Pour iOS (facultatif mais recommandé pour la compatibilité) :**
    Si vous ciblez iOS, `map.html` doit être inclus dans le bundle de l'application.
    *   Ouvrez votre projet dans Xcode (`ios/<VotreProjet>.xcworkspace`).
    *   Dans le "Project Navigator" (le panneau de gauche), faites un clic droit sur le dossier de votre projet.
    *   Sélectionnez "Add Files to <VotreProjet>...".
    *   Naviguez jusqu'à l'emplacement de votre `map.html`, sélectionnez-le et cliquez sur "Add". Assurez-vous que l'option "Copy items if needed" est cochée et que votre cible est sélectionnée.

4.  **Tester l'application :**
    Exécutez votre application React Native :
    ```bash
    npx react-native run-android
    # ou
    npx react-native run-ios
    ```

Ceci termine la configuration de la page `allEventScreen` pour implémenter le module de carte OpenStreetMap.