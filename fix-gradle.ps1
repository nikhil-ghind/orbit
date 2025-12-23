# Fix Gradle build issues - Run this in PowerShell as Administrator

Write-Host "=== Gradle Build Fix Script ===" -ForegroundColor Cyan

# Step 1: Stop all Gradle daemons
Write-Host "`n[1/6] Stopping Gradle daemons..." -ForegroundColor Yellow
Set-Location "D:\projects\orbit\client\android"
.\gradlew --stop
Start-Sleep -Seconds 2

# Step 2: Kill any remaining Java processes
Write-Host "`n[2/6] Stopping Java processes..." -ForegroundColor Yellow
Get-Process | Where-Object {$_.ProcessName -like "*java*"} | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 3

# Step 3: Delete local Gradle cache
Write-Host "`n[3/6] Deleting local Gradle cache..." -ForegroundColor Yellow
Remove-Item -Recurse -Force "D:\projects\orbit\client\android\.gradle" -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force "D:\projects\orbit\client\android\app\build" -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force "D:\projects\orbit\client\android\build" -ErrorAction SilentlyContinue

# Step 4: Delete global Gradle cache (nuclear option)
Write-Host "`n[4/6] Deleting global Gradle cache..." -ForegroundColor Yellow
Remove-Item -Recurse -Force "$env:USERPROFILE\.gradle\caches" -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force "$env:USERPROFILE\.gradle\daemon" -ErrorAction SilentlyContinue

# Step 5: Set JAVA_HOME to JDK 21
Write-Host "`n[5/6] Setting JAVA_HOME..." -ForegroundColor Yellow
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"

Write-Host "JAVA_HOME set to: $env:JAVA_HOME" -ForegroundColor Green
& java -version

# Step 6: Instructions
Write-Host "`n[6/6] Cleanup complete!" -ForegroundColor Green
Write-Host "`nNext steps:" -ForegroundColor Cyan
Write-Host "1. Keep this PowerShell window open (JAVA_HOME is set here)"
Write-Host "2. Run: cd D:\projects\orbit\client"
Write-Host "3. Run: npm run android"
Write-Host "`nIf you still get errors, try running Android Studio and let it index/sync first."
