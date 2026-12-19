@echo off
rem Starts the CMS with no console window. The server opens the browser itself
rem and shuts down on its own once the last CMS tab is closed.
rem Output goes to CMS\logs\cms.log.
powershell -NoProfile -WindowStyle Hidden -Command "Start-Process -FilePath 'node' -ArgumentList 'server.js' -WorkingDirectory '%~dp0.' -WindowStyle Hidden"
