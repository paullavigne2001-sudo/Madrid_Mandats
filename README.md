# Squelette comparateur MADRID / MANDATS

## 1. Structure
- `frontend/` : interface web
- `backend/` : API Python FastAPI
- `storage/uploads/` : fichiers Excel importés
- `storage/results/` : fichiers Excel résultat
- `storage/json/` : données JSON pour l'interface

## 2. Démarrage local
### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn app:app --reload
```

### Frontend
Ouvrir `frontend/index.html` dans un navigateur.
Si besoin, servir le dossier avec un petit serveur local.

## 3. Flux
1. Charger un fichier Excel dans l'interface
2. L'interface envoie le fichier à l'API
3. L'API exécute le contrôle Python
4. L'API enregistre :
   - le fichier source
   - le fichier résultat Excel
   - le JSON de restitution
5. L'interface recharge la liste des contrôles
6. L'utilisateur peut :
   - ouvrir un contrôle
   - filtrer par compte
   - filtrer par vision
   - télécharger le résultat
   - supprimer le contrôle

## 4. À brancher ensuite
Dans `backend/app.py`, remplacer la fonction `run_analysis_stub(...)`
par ton vrai moteur Python.