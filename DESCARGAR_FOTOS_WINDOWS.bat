@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Descargando fotos (Unsplash, licencia libre) a assets\img\fotos ...
if not exist "assets\img\fotos" mkdir "assets\img\fotos"
powershell -NoProfile -Command "Invoke-WebRequest -Uri 'https://images.unsplash.com/photo-1642055514517-7b52288890ec?auto=format&fit=crop&w=1600&q=80' -OutFile 'assets\img\fotos\farmacia.jpg'" && echo   OK farmacia.jpg
powershell -NoProfile -Command "Invoke-WebRequest -Uri 'https://images.unsplash.com/photo-1758691461935-202e2ef6b69f?auto=format&fit=crop&w=1600&q=80' -OutFile 'assets\img\fotos\consulta.jpg'" && echo   OK consulta.jpg
powershell -NoProfile -Command "Invoke-WebRequest -Uri 'https://images.unsplash.com/photo-1758691463620-188ca7c1a04f?auto=format&fit=crop&w=1600&q=80' -OutFile 'assets\img\fotos\teleconsulta.jpg'" && echo   OK teleconsulta.jpg
powershell -NoProfile -Command "Invoke-WebRequest -Uri 'https://images.unsplash.com/photo-1580281657529-557a6abb6387?auto=format&fit=crop&w=1600&q=80' -OutFile 'assets\img\fotos\farmaceutico.jpg'" && echo   OK farmaceutico.jpg
powershell -NoProfile -Command "Invoke-WebRequest -Uri 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?auto=format&fit=crop&w=1600&q=80' -OutFile 'assets\img\fotos\medicamentos.jpg'" && echo   OK medicamentos.jpg
echo.
echo Listo. Ya puedes abrir index.html o subir la carpeta a GitHub.
pause
