from datetime import datetime
from pathlib import Path
import json
import shutil
import uuid

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent
UPLOAD_DIR = BASE_DIR / "storage" / "uploads"
RESULT_DIR = BASE_DIR / "storage" / "results"
JSON_DIR = BASE_DIR / "storage" / "json"

for p in [UPLOAD_DIR, RESULT_DIR, JSON_DIR]:
    p.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="Comparateur MADRID / MANDATS")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def run_analysis_stub(input_file: Path, result_xlsx: Path, result_json: Path):
    # TODO: remplacer ce bloc par le vrai moteur Python
    # Sortie minimale pour brancher l'interface

    anomalies = [
        {
            "priorite": "Info",
            "vision": "Métier",
            "compte": "H205100",
            "type": "Exemple",
            "impact": 0,
            "cle": "",
            "ref_fiche": "",
            "constat": "Remplacer run_analysis_stub par le vrai moteur.",
            "action": "Brancher le moteur Python.",
            "detail": "Squelette opérationnel."
        }
    ]

    synthese_comptes = [
        {
            "compte": "H205100",
            "total_madrid": 1000,
            "total_mandats": 900,
            "ecart_global": 100,
            "controle_final": "ANOMALIES"
        }
    ]

    with pd.ExcelWriter(result_xlsx, engine="openpyxl") as writer:
        pd.DataFrame(anomalies).to_excel(writer, sheet_name="anomalies", index=False)
        pd.DataFrame(synthese_comptes).to_excel(writer, sheet_name="synthese_comptes", index=False)

    payload = {
        "anomalies": anomalies,
        "synthese_comptes": synthese_comptes
    }
    result_json.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

def job_meta(job_id: str, filename: str):
    return {
        "id": job_id,
        "filename": filename,
        "created_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }

@app.get("/jobs")
def list_jobs():
    jobs = []
    for meta_file in sorted(JSON_DIR.glob("*.meta.json"), reverse=True):
        jobs.append(json.loads(meta_file.read_text(encoding="utf-8")))
    return jobs

@app.post("/jobs")
async def create_job(file: UploadFile = File(...)):
    job_id = uuid.uuid4().hex[:10]
    ext = Path(file.filename).suffix.lower()
    if ext not in [".xlsx", ".xls"]:
        raise HTTPException(status_code=400, detail="Format de fichier non supporté")

    input_path = UPLOAD_DIR / f"{job_id}{ext}"
    result_xlsx = RESULT_DIR / f"{job_id}_resultat.xlsx"
    result_json = JSON_DIR / f"{job_id}.json"
    meta_path = JSON_DIR / f"{job_id}.meta.json"

    with input_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    run_analysis_stub(input_path, result_xlsx, result_json)
    meta = job_meta(job_id, file.filename)
    meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    return meta

@app.get("/jobs/{job_id}")
def get_job(job_id: str):
    meta_path = JSON_DIR / f"{job_id}.meta.json"
    result_json = JSON_DIR / f"{job_id}.json"
    if not meta_path.exists() or not result_json.exists():
        raise HTTPException(status_code=404, detail="Contrôle introuvable")

    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    payload = json.loads(result_json.read_text(encoding="utf-8"))
    return {**meta, **payload}

@app.get("/jobs/{job_id}/download")
def download_job(job_id: str):
    path = RESULT_DIR / f"{job_id}_resultat.xlsx"
    if not path.exists():
        raise HTTPException(status_code=404, detail="Résultat introuvable")
    return FileResponse(path, filename=path.name)

@app.delete("/jobs/{job_id}")
def delete_job(job_id: str):
    for path in [
        JSON_DIR / f"{job_id}.meta.json",
        JSON_DIR / f"{job_id}.json",
        RESULT_DIR / f"{job_id}_resultat.xlsx",
    ]:
        if path.exists():
            path.unlink()

    for upload in UPLOAD_DIR.glob(f"{job_id}.*"):
        if upload.exists():
            upload.unlink()

    return {"deleted": job_id}