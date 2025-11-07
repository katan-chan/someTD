@echo off
echo Installing backend dependencies...
cd server
call npm install
echo.
echo Done! Now you can run:
echo   cd server
echo   npm run dev
pause
