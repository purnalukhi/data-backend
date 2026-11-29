@echo off
title DataInsight AI - Backend
echo Starting DataInsight AI Backend...
set PATH=C:\Program Files\Python313;C:\Program Files\Python313\Scripts;%PATH%
cd /d "%~dp0backend"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
pause
