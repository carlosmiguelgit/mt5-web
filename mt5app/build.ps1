$ErrorActionPreference = 'Continue'
# pastas de ferramentas ficam em D:\mt5app (sdk e jdk nao entram no repo)
$P = if ($PSScriptRoot) { $PSScriptRoot } else { 'D:\mt5web\mt5app' }
$TOOLS = 'D:\mt5app'
$SDK = if (Test-Path (Join-Path $TOOLS 'sdk')) { Join-Path $TOOLS 'sdk' } else { Join-Path $P 'tools\sdk' }
$BT  = Join-Path $SDK 'bt\android-14'
$PLATFORM = Join-Path $SDK 'plat\android-35\android.jar'
$JAVA = $env:JAVA_BIN
if (-not $JAVA) { $JAVA = Join-Path $TOOLS 'jdk17\jdk-17.0.21.1+2\bin' }
if (-not (Test-Path (Join-Path $JAVA 'javac.exe'))) { $JAVA = Join-Path $P 'tools\jdk17\jdk-17.0.21.1+2\bin' }
$B = Join-Path $P 'build'
if (Test-Path $B) { Remove-Item $B -Recurse -Force }
New-Item -ItemType Directory -Force -Path $B, (Join-Path $B 'gen'), (Join-Path $B 'classes'), (Join-Path $B 'dex') | Out-Null

Write-Host '[1/6] aapt2 compile'
& (Join-Path $BT 'aapt2.exe') compile --dir (Join-Path $P 'res') -o (Join-Path $B 'res.zip')
if ($LASTEXITCODE -ne 0) { throw 'aapt2 compile falhou' }

Write-Host '[2/6] aapt2 link'
& (Join-Path $BT 'aapt2.exe') link -o (Join-Path $B 'app.apk') -I $PLATFORM --manifest (Join-Path $P 'AndroidManifest.xml') -R (Join-Path $B 'res.zip') --java (Join-Path $B 'gen') --min-sdk-version 21 --target-sdk-version 34 --version-code 1 --version-name '1.0' --auto-add-overlay
if ($LASTEXITCODE -ne 0) { throw 'aapt2 link falhou' }

Write-Host '[3/6] javac'
& (Join-Path $JAVA 'javac.exe') -J-Xmx96m -J-XX:+UseSerialGC -source 8 -target 8 -nowarn -bootclasspath $PLATFORM -classpath $PLATFORM -d (Join-Path $B 'classes') (Join-Path $P 'src\com\carlos\mt5web\MainActivity.java') (Join-Path $P 'src\com\carlos\mt5web\PonteSaldo.java') (Join-Path $P 'src\com\carlos\mt5web\PonteService.java') (Join-Path $B 'gen\com\carlos\mt5web\R.java') 2>&1
if ($LASTEXITCODE -ne 0) { throw 'javac falhou' }

Write-Host '[4/6] d8'
$classes = Get-ChildItem (Join-Path $B 'classes') -Recurse -Filter *.class | ForEach-Object { $_.FullName }
& (Join-Path $BT 'd8.bat') -JXmx96m -JXX:+UseSerialGC --lib $PLATFORM --min-api 21 --output (Join-Path $B 'dex') @classes
if ($LASTEXITCODE -ne 0) { throw 'd8 falhou' }

Write-Host '[5/6] empacotando'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open((Join-Path $B 'app.apk'), 'Update')
[System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, (Join-Path $B 'dex\classes.dex'), 'classes.dex', [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
$zip.Dispose()
& (Join-Path $BT 'zipalign.exe') -p -f 4 (Join-Path $B 'app.apk') (Join-Path $B 'aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'zipalign falhou' }

Write-Host '[6/6] assinando'
$ks = Join-Path $P 'debug.keystore'
if (-not (Test-Path $ks)) {
  & (Join-Path $JAVA 'keytool.exe') -genkeypair -keystore $ks -storepass android -keypass android -alias androiddebugkey -dname 'CN=Android Debug,O=Android,C=US' -keyalg RSA -keysize 2048 -validity 10000
}
& (Join-Path $BT 'apksigner.bat') sign --ks $ks --ks-pass pass:android --key-pass pass:android --out (Join-Path $P 'mt5web.apk') (Join-Path $B 'aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'apksigner falhou' }
& (Join-Path $BT 'apksigner.bat') verify --print-certs (Join-Path $P 'mt5web.apk') | Select-Object -First 3
Write-Host ('APK: ' + (Join-Path $P 'mt5web.apk') + '  ' + [math]::Round((Get-Item (Join-Path $P 'mt5web.apk')).Length/1KB,1) + ' KB')