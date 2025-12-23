@echo off
echo ========================================
echo Android Development Environment Check
echo ========================================
echo.

echo [1/5] Checking ANDROID_HOME...
if defined ANDROID_HOME (
    echo [OK] ANDROID_HOME is set to: %ANDROID_HOME%
) else (
    echo [ERROR] ANDROID_HOME is not set
)
echo.

echo [2/5] Checking JAVA_HOME...
if defined JAVA_HOME (
    echo [OK] JAVA_HOME is set to: %JAVA_HOME%
) else (
    echo [WARNING] JAVA_HOME is not set (optional but recommended)
)
echo.

echo [3/5] Checking ADB...
where adb >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo [OK] ADB is in PATH
    adb version | findstr "Android Debug Bridge"
) else (
    echo [ERROR] ADB not found in PATH
)
echo.

echo [4/5] Checking Emulator command...
where emulator >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo [OK] Emulator is in PATH
    emulator -list-avds
) else (
    echo [ERROR] Emulator not found in PATH
)
echo.

echo [5/5] Checking for connected devices...
adb devices
echo.

echo ========================================
echo Setup verification complete!
echo ========================================
echo.
echo If all checks passed, you're ready to run:
echo   cd client
echo   npm run android
echo.
pause
