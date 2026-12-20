# Banco de pruebas por CDP: abre Edge aparte (perfil temporal, puerto 9222), carga una URL y ejecuta pasos.
# Uso:  powershell -File tools\cdp.ps1 -Url "http://localhost:8000/?scene=piscina" -Steps "wait 2500 ;; eval __oleaje.S.scene ;; shot C:\ruta\a.png"
# Pasos: wait <ms> | eval <js> | shot <ruta.png> | key <tecla> | click <x> <y> | drag <x1> <y1> <x2> <y2> | reload
#        waitfor <timeoutMs> <js>  (espera a que la expresión sea true) | save <ruta> <js>  (guarda el texto devuelto)
# Flags de Edge extra: -Flags '--enable-webgpu-developer-features'
param(
  [string]$Url = 'http://localhost:8000/',
  [string[]]$Steps = @(),
  [int]$W = 1600, [int]$H = 1000,
  [switch]$NoVsync,   # medir GPU: sin sincronía vertical
  [switch]$Keep,      # dejar Edge abierto al terminar
  [string[]]$Flags = @(),  # flags extra de Edge (p. ej. --enable-webgpu-developer-features)
  [int]$Port = 9222,       # puerto de depuración: usar otro si hay otra sesión usando el 9222 (dos scripts con el mismo puerto/perfil se pisan y se matan el Edge)
  [string]$ProfileName = 'oleaje-cdp-profile'   # perfil temporal de Edge (distinto por proyecto/sesión)
)
$ErrorActionPreference = 'Stop'
# con -File, powershell no separa las comas: los pasos se pueden pasar como una sola cadena separada por " ;; "
$Steps = @(($Steps -join ' ;; ') -split ' ;; ' | Where-Object { $_ })
$port = $Port
$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$prof = Join-Path $env:TEMP $ProfileName
function Test-Port { try { (Invoke-WebRequest "http://127.0.0.1:$port/json/version" -UseBasicParsing -TimeoutSec 1) | Out-Null; $true } catch { $false } }
$started = $null
if (-not (Test-Port)) {
  $a = @("--remote-debugging-port=$port", "--user-data-dir=$prof", "--window-size=$W,$H", '--no-first-run', '--no-default-browser-check', '--ignore-gpu-blocklist', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-features=CalculateNativeWinOcclusion', 'about:blank')
  if ($NoVsync) { $a += '--disable-gpu-vsync', '--disable-frame-rate-limit' }
  if ($Flags.Count) { $a += $Flags }
  $started = Start-Process $edge -ArgumentList $a -PassThru
  for ($i = 0; $i -lt 40 -and -not (Test-Port); $i++) { Start-Sleep -Milliseconds 250 }
}
$tabs = Invoke-RestMethod "http://127.0.0.1:$port/json" | Where-Object { $_.type -eq 'page' }
$ws = New-Object System.Net.WebSockets.ClientWebSocket
$ws.ConnectAsync([Uri]$tabs[0].webSocketDebuggerUrl, [Threading.CancellationToken]::None).Wait()
$script:id = 0
$script:log = New-Object System.Collections.ArrayList
function Recv {
  $buf = New-Object byte[] 1048576; $sb = New-Object Text.StringBuilder
  do { $seg = New-Object ArraySegment[byte] -ArgumentList (, $buf); $r = $ws.ReceiveAsync($seg, [Threading.CancellationToken]::None).Result
       [void]$sb.Append([Text.Encoding]::UTF8.GetString($buf, 0, $r.Count)) } until ($r.EndOfMessage)
  $sb.ToString() | ConvertFrom-Json
}
function Cmd($method, $params = @{}) {
  $script:id++; $my = $script:id
  $msg = @{ id = $my; method = $method; params = $params } | ConvertTo-Json -Depth 10 -Compress
  $bytes = [Text.Encoding]::UTF8.GetBytes($msg)
  $ws.SendAsync((New-Object ArraySegment[byte] -ArgumentList (, $bytes)), 'Text', $true, [Threading.CancellationToken]::None).Wait()
  while ($true) {
    $m = Recv
    if ($m.id -eq $my) { if ($m.error) { throw ($m.error | ConvertTo-Json -Compress) }; return $m.result }
    if ($m.method -eq 'Runtime.exceptionThrown') { [void]$script:log.Add('EXC ' + $m.params.exceptionDetails.text + ' ' + $m.params.exceptionDetails.exception.description) }
    if ($m.method -eq 'Runtime.consoleAPICalled' -and $m.params.type -in 'error', 'warning') { [void]$script:log.Add($m.params.type + ' ' + (($m.params.args | ForEach-Object { $_.value }) -join ' ')) }
  }
}
function Eval($js) {
  $r = Cmd 'Runtime.evaluate' @{ expression = $js; awaitPromise = $true; returnByValue = $true }
  if ($r.exceptionDetails) { return 'ERROR: ' + $r.exceptionDetails.exception.description }
  if ($null -eq $r.result.value) { return $r.result.description }
  if ($r.result.value -is [string]) { return $r.result.value }
  $r.result.value | ConvertTo-Json -Depth 6 -Compress
}
[void](Cmd 'Runtime.enable'); [void](Cmd 'Page.enable')
[void](Cmd 'Emulation.setDeviceMetricsOverride' @{ width = $W; height = $H; deviceScaleFactor = 1; mobile = $false })
[void](Cmd 'Page.bringToFront' @{})
[void](Cmd 'Emulation.setFocusEmulationEnabled' @{ enabled = $true })
[void](Cmd 'Page.navigate' @{ url = $Url })
Start-Sleep -Milliseconds 1500
foreach ($s in $Steps) {
  $p = $s -split ' ', 2
  switch ($p[0]) {
    'wait'   { Start-Sleep -Milliseconds ([int]$p[1]) }
    'eval'   { Write-Output (Eval $p[1]) }
    'shot'   { $r = Cmd 'Page.captureScreenshot' @{ format = 'png' }; [IO.File]::WriteAllBytes($p[1], [Convert]::FromBase64String($r.data)); Write-Output "shot $($p[1])" }
    'key'    { $k = $p[1]; foreach ($t in 'keyDown', 'keyUp') { [void](Cmd 'Input.dispatchKeyEvent' @{ type = $t; key = $k; text = $k; code = $(if ($k.Length -eq 1) { 'Key' + $k.ToUpper() } else { $k }) ; windowsVirtualKeyCode = [int][char]$k.ToUpper()[0] }) } }
    'click'  { $c = $p[1] -split ' '; foreach ($t in 'mousePressed', 'mouseReleased') { [void](Cmd 'Input.dispatchMouseEvent' @{ type = $t; x = [double]$c[0]; y = [double]$c[1]; button = 'left'; clickCount = 1 }) } }
    'drag'   { $c = $p[1] -split ' '; $x1 = [double]$c[0]; $y1 = [double]$c[1]; $x2 = [double]$c[2]; $y2 = [double]$c[3]
               [void](Cmd 'Input.dispatchMouseEvent' @{ type = 'mousePressed'; x = $x1; y = $y1; button = 'left'; clickCount = 1 })
               for ($i = 1; $i -le 12; $i++) { [void](Cmd 'Input.dispatchMouseEvent' @{ type = 'mouseMoved'; x = $x1 + ($x2 - $x1) * $i / 12; y = $y1 + ($y2 - $y1) * $i / 12; button = 'left'; buttons = 1 }); Start-Sleep -Milliseconds 16 }
               [void](Cmd 'Input.dispatchMouseEvent' @{ type = 'mouseReleased'; x = $x2; y = $y2; button = 'left'; clickCount = 1 }) }
    'reload' { [void](Cmd 'Page.reload' @{}); Start-Sleep -Milliseconds 1500 }
    # waitfor <timeoutMs> <js>: sondea cada 500 ms hasta que la expresión sea verdadera (para bancos largos)
    'waitfor' { $q = $p[1] -split ' ', 2; $t0 = Get-Date; $ok = $false
                while (((Get-Date) - $t0).TotalMilliseconds -lt [int]$q[0]) { if ((Eval $q[1]) -eq 'true') { $ok = $true; break }; Start-Sleep -Milliseconds 500 }
                if (-not $ok) { Write-Output "waitfor: tiempo agotado ($($q[0]) ms): $($q[1])" } }
    # save <ruta> <js>: guarda en un archivo el texto que devuelve la expresión
    'save'   { $q = $p[1] -split ' ', 2; $txt = Eval $q[1]; [IO.File]::WriteAllText($q[0], $txt, (New-Object Text.UTF8Encoding $false)); Write-Output "guardado $($q[0]) ($($txt.Length) car.)" }
    default  { Write-Output "paso desconocido: $s" }
  }
}
if ($script:log.Count) { Write-Output '--- consola ---'; $script:log | ForEach-Object { Write-Output $_ } }
$ws.Dispose()
if ($started -and -not $Keep) { Stop-Process -Id $started.Id -Force -ErrorAction SilentlyContinue; Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$ProfileName*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue } }
