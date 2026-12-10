$ErrorActionPreference = 'Continue'
$SDK = 'D:\mt5app\sdk'
$BT  = Join-Path $SDK 'bt\android-14'
$PLATFORM = Join-Path $SDK 'plat\android-35\android.jar'
$JAVA = 'D:\mt5app\jdk17\jdk-17.0.21.1+2\bin'
$P = 'D:\mt5web\ewusapp'
$B = Join-Path $P 'build'
if (Test-Path $B) { Remove-Item $B -Recurse -Force }
New-Item -ItemType Directory -Force -Path $B, (Join-Path $B 'gen'), (Join-Path $B 'classes'), (Join-Path $B 'dex') | Out-Null
Write-Host '[1/6] aapt2 compile'
& (Join-Path $BT 'aapt2.exe') compile --dir (Join-Path $P 'res') -o (Join-Path $B 'res.zip')
if ($LASTEXITCODE -ne 0) { throw 'aapt2 compile falhou' }
Write-Host '[2/6] aapt2 link'
& (Join-Path $BT 'aapt2.exe') link -o (Join-Path $B 'app.apk') -I $PLATFORM --manifest (Join-Path $P 'AndroidManifest.xml') -R (Join-Path $B 'res.zip') --java (Join-Path $B 'gen') --min-sdk-version 21 --target-sdk-version 34 --version-code 3 --version-name '1.2' --auto-add-overlay
if ($LASTEXITCODE -ne 0) { throw 'aapt2 link falhou' }
Write-Host '[3/6] javac'
& (Join-Path $JAVA 'javac.exe') -source 8 -target 8 -nowarn -bootclasspath $PLATFORM -classpath $PLATFORM -d (Join-Path $B 'classes') (Join-Path $P 'src\com\carlos\ewus\MainActivity.java') (Join-Path $P 'src\com\carlos\ewus\Parada.java') (Join-Path $P 'src\com\carlos\ewus\Vigia.java') (Join-Path $B 'gen\com\carlos\ewus\R.java') 2>&1
if ($LASTEXITCODE -ne 0) { throw 'javac falhou' }
Write-Host '[4/6] d8'
$classes = Get-ChildItem (Join-Path $B 'classes') -Recurse -Filter *.class | ForEach-Object { $_.FullName }
& (Join-Path $BT 'd8.bat') --lib $PLATFORM --min-api 21 --output (Join-Path $B 'dex') @classes
if ($LASTEXITCODE -ne 0) { throw 'd8 falhou' }
Write-Host '[5/6] empacotando'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open((Join-Path $B 'app.apk'), 'Update')
[System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, (Join-Path $B 'dex\classes.dex'), 'classes.dex', [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
$zip.Dispose()
& (Join-Path $BT 'zipalign.exe') -p -f 4 (Join-Path $B 'app.apk') (Join-Path $B 'aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'zipalign falhou' }
Write-Host '[6/6] assinando'
$ks = 'D:\mt5web\exnessapp\debug.keystore'
& (Join-Path $BT 'apksigner.bat') sign --ks $ks --ks-pass pass:android --key-pass pass:android --out (Join-Path $P 'ewus.apk') (Join-Path $B 'aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'apksigner falhou' }
Write-Host ('APK: ' + (Join-Path $P 'ewus.apk'))