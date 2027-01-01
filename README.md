# Civitas - projet complet pour integration

Cette copie contient les sources partageables du projet Civitas et les ajouts de preparation des quatre membres. Les dependances installees, builds, profils de navigateur, cles privees et secrets locaux ne sont pas inclus. Les adresses deployees et le manifeste Hardhat sont generes apres deploiement; le contrat enregistre alors `contracts/deployments/besu-1337.json` localement.

Le niveau 100 % signifie que tous les fichiers de code source et de configuration partageables du depot principal sont integres dans cette copie. Il ne signifie pas que chaque exigence du cahier des charges est terminee ni que le projet est pret pour la production.

## Architecture

```text
civitas/
- blockchain/        Besu QBFT, genesis et generateur local des cles
- backend/           API FastAPI, consensus applicatif, reputation et stockage
- contracts/         contrats Solidity, tests Hardhat et scripts de deploiement
- experiments/       signatures, charge et etudes de cas multi-domaines
- interface/         React/Vite, MetaMask, tableau de bord et ville Pixi
- scripts/           passerelle de developpement et demarrage Docker
- docker-compose.yml services Besu, PostgreSQL, API et interface
- .env.example       noms des parametres locaux; aucune valeur secrete
```

## Repartition pour le push

1. **Membre 1 - Reseau Besu**
   - `blockchain/`, `docker-compose.yml`, `.env.example`, `.gitignore`, `.prettierrc.json`, `scripts/start.ps1` et le contrat `contracts/contracts/UrbanDecisionLog.sol`.
   - Commit : `feat(reseau): integrer QBFT et le journal Solidity des decisions`
2. **Membre 2 - Consensus adaptatif et API**
   - `backend/`, `scripts/dev_gateway.py` et `contracts/contracts/CityActorRegistry.sol`.
   - Commit : `feat(backend): integrer le registre Solidity et la validation des mesures`
3. **Membre 3 - Interface**
   - `interface/`, `contracts/contracts/CivitasToken.sol` et `contracts/contracts/UrbanAsset.sol`.
   - Commit : `feat(interface): integrer les contrats Solidity CIV et actifs urbains`
4. **Membre 4 - Contrats, tests et simulations**
   - `contracts/.gitignore`, `contracts/README.md`, `contracts/hardhat.config.js`, `contracts/package.json`, `contracts/package-lock.json`, `contracts/scripts/`, `contracts/test/`, `contracts/contracts/UrbanGovernance.sol` et `experiments/`.
   - Il garde donc un contrat Solidity et integre/teste les cinq contrats ensemble.
   - Commit : `feat(contrats): integrer la gouvernance et les tests multi-domaines`

Les cinq fichiers Solidity restent tous sous `contracts/contracts/` dans le depot final. Leur attribution indique qui porte chaque contrat; elle ne demande pas de les deplacer dans `backend/`, `interface/` ou `blockchain/`.

## Demarrage

1. Installer Docker Desktop et Node.js.
2. Depuis la racine, lancer `./scripts/start.ps1`.
3. Ouvrir `http://localhost:5173` et `http://localhost:8000/docs`.
4. Pour deployer les contrats sur Besu, definir localement `BESU_DEPLOYER_PRIVATE_KEY`, puis lancer `npm ci` et `npm run deploy:besu` dans `contracts/`. Le deploiement cree le manifeste d'adresses.

Le depot partage ne contient pas les cles de validateurs. Au premier lancement, `scripts/start.ps1` genere quatre cles QBFT locales si elles sont absentes, puis demarre les services. Ne partage jamais `.env` ou `blockchain/besu/networkFiles/keys/`.

Pour compiler l'interface : `cd interface`, `npm ci`, `npm run build`.
Pour compiler et tester les contrats : `cd contracts`, `npm ci`, `npm run compile`, `npm test`.
Pour lancer les scenarios : `python experiments/multi_domain_scenarios.py` et `python experiments/load_attack.py --requests 1000 --concurrency 25`.

QBFT est le consensus des validateurs. Round-Robin, PoA et BFT dans l'API sont des politiques applicatives d'approbation; ils ne remplacent pas QBFT. La simulation d'etudes de cas dans l'interface calcule localement des resultats et n'ecrit pas par elle-meme sur Besu.

Ne pousse jamais `.env`, les cles privees, `node_modules/`, `artifacts/`, `cache/`, `dist/` ou `__pycache__/`. Conserve les `package-lock.json`.
