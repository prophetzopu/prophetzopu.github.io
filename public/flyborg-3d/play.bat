@echo off
echo Launching FLYBORG: RESONANT EDITION on http://localhost:4173 ...
start "" http://localhost:4173
py server.py || python -m http.server 4173
