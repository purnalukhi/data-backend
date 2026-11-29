@echo off
title DataInsight AI - Frontend
echo Starting DataInsight AI Frontend...
set PATH=C:\Users\USER 1\AppData\Local\Programs\nodejs;%PATH%
cd /d "%~dp0frontend"
npm run dev
pause
