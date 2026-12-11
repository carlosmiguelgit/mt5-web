$ErrorActionPreference='Stop'
$SDK='D:\mt5app\sdk'; $BT=Join-Path $SDK 'bt\android-14'; $PLATFORM=Join-Path $SDK 'plat\android-35\android.jar'; $JAVA='D:\mt5app\jdk17\jdk-17.0.21.1+2\bin'; $P='D:\mt5web\Telegram'; $B=Join-Path $P 'build'
if(Test-Path $B){Remove-Item $B -Recurse -Force}
New-Item -ItemType Directory -Force -Path "$B\gen","$B\classes","$B\dex","$B\assets" | Out-Null
& "$BT\aapt2.exe" compile --dir "$P\res" -o "$B\res.zip"; if($LASTEXITCODE -ne 0){throw 'aapt2 compile falhou'}
& "$BT\aapt2.exe" link -o "$B\app.apk" -I $PLATFORM --manifest "$P\AndroidManifest.xml" -R "$B\res.zip" --java "$B\gen" --min-sdk-version 21 --target-sdk-version 34 --version-code 1 --version-name '1.0' --auto-add-overlay; if($LASTEXITCODE -ne 0){throw 'aapt2 link falhou'}
$ErrorActionPreference='Continue'; & "$JAVA\javac.exe" -source 8 -target 8 -nowarn -bootclasspath $PLATFORM -classpath $PLATFORM -d "$B\classes" "$P\src\com\carlos\telegram\MainActivity.java" "$B\gen\com\carlos\telegram\R.java"; $ec=$LASTEXITCODE; $ErrorActionPreference='Stop'; if($ec -ne 0){throw 'javac falhou'}
$classes=Get-ChildItem "$B\classes" -Recurse -Filter *.class | ForEach-Object {$_.FullName}
& "$BT\d8.bat" --lib $PLATFORM --min-api 21 --output "$B\dex" @classes; if($LASTEXITCODE -ne 0){throw 'd8 falhou'}
Copy-Item "$P\assets\index.html" "$B\assets\index.html"
Copy-Item "$P\assets\icons" "$B\assets\icons" -Recurse
Copy-Item "$P\assets\prints" "$B\assets\prints" -Recurse
Copy-Item "$P\assets\reactions" "$B\assets\reactions" -Recurse
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[System.IO.Compression.ZipFile]::Open("$B\app.apk",'Update')
[System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,"$B\dex\classes.dex",'classes.dex',[System.IO.Compression.CompressionLevel]::Optimal)|Out-Null
[System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,"$B\assets\index.html",'assets/index.html',[System.IO.Compression.CompressionLevel]::Optimal)|Out-Null
Get-ChildItem "$B\assets\icons" -File -Recurse | ForEach-Object {
  $entry = 'assets/icons/' + $_.Name
  [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$_.FullName,$entry,[System.IO.Compression.CompressionLevel]::Optimal)|Out-Null
}
Get-ChildItem "$B\assets\reactions" -File -Recurse | ForEach-Object {
  $entry = 'assets/reactions/' + $_.Name
  [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$_.FullName,$entry,[System.IO.Compression.CompressionLevel]::Optimal)|Out-Null
}
Get-ChildItem "$B\assets\prints" -File -Recurse | ForEach-Object {
  $entry = 'assets/prints/' + $_.Name
  [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$_.FullName,$entry,[System.IO.Compression.CompressionLevel]::Optimal)|Out-Null
}
$zip.Dispose()
& "$BT\zipalign.exe" -p -f 4 "$B\app.apk" "$B\aligned.apk"; if($LASTEXITCODE -ne 0){throw 'zipalign falhou'}
$ks='D:\mt5app\debug.keystore'
& "$BT\apksigner.bat" sign --ks $ks --ks-pass pass:android --key-pass pass:android --out "$P\Telegram.apk" "$B\aligned.apk"; if($LASTEXITCODE -ne 0){throw 'assinatura falhou'}
& "$BT\apksigner.bat" verify --print-certs "$P\Telegram.apk" | Select-Object -First 3
Write-Host "APK: $P\Telegram.apk"
