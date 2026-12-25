# Backend et consensus

Le membre 2 travaille sous `app/`. `consensus.py`, `domain.py` et `schemas.py` forment le point de départ du consensus applicatif et des événements. L’API complète continue de tourner depuis le dépôt parent pendant cette phase de contribution.

Le serveur de développement se trouve dans `../scripts/dev_gateway.py` ; il relaie les appels vers l’API Civitas sur le port 8000. QBFT est exécuté par Besu ; les politiques dans `consensus.py` ne remplacent pas QBFT.
