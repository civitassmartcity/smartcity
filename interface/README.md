# Interface Civitas

Cette application React/Vite est l'interface du projet Civitas. Elle comprend l'entree MetaMask, la carte urbaine Pixi, les capteurs, le tableau de bord, l'activite, les actifs ERC-721, l'economie CIV et la gouvernance. Une page d'etudes de cas permet aussi de simuler localement les domaines mobilite, energie, environnement et securite.

Depuis ce dossier :

```powershell
npm ci
npm run dev
```

L'application appelle l'API a `http://localhost:8000` et attend le reseau Civitas Besu local, chain ID `1337`, pour les actions signees. Pour produire les fichiers statiques Docker : `npm run build`.
