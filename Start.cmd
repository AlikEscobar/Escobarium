@echo off
cd /d "%~dp0"
title Escobarium 1.0 - Strudel 5.2
if exist ".venv\Scripts\python.exe" (
  ".venv\Scripts\python.exe" dashboard.py
) else (
  echo Using Python 3.12 from your system. For telemetry setup see README.md.
  py -3.12 dashboard.py
)
if errorlevel 1 pause
