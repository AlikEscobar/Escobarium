@echo off
cd /d "%~dp0"
title Escobarium 1.5 - Strudel 5.7
if exist ".venv\Scripts\python.exe" (
  ".venv\Scripts\python.exe" -B -X utf8 dashboard.py
) else (
  echo Using Python 3.12 from your system. For telemetry setup see README.md.
  py -3.12 -B -X utf8 dashboard.py
)
if errorlevel 1 pause
