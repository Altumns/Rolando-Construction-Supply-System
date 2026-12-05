param([int]$Offset = 0, [int]$Limit = 21)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$captureRoot = Join-Path $projectRoot 'outputs\screenshots\full-ui'
$errorLog = Join-Path $projectRoot 'outputs\screenshots\browser-errors.txt'
$chromePath = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$profilePath = Join-Path $projectRoot 'outputs\chrome-profile'
New-Item -ItemType Directory -Force -Path $captureRoot | Out-Null

$screens = @(
    @{ Name = 'login'; Path = '/login' }, @{ Name = 'forgot-password'; Path = '/forgot-password' },
    @{ Name = 'reset-password'; Path = '/reset-password' }, @{ Name = 'owner-dashboard'; Path = '/owner/dashboard' },
    @{ Name = 'owner-inventory'; Path = '/owner/inventory' }, @{ Name = 'owner-stock-in'; Path = '/owner/stock-in' },
    @{ Name = 'owner-stock-out'; Path = '/owner/stock-out' }, @{ Name = 'owner-adjust-stock'; Path = '/owner/adjust-stock' },
    @{ Name = 'owner-low-stock'; Path = '/owner/low-stock' }, @{ Name = 'owner-stock-counts'; Path = '/owner/stock-counts' },
    @{ Name = 'staff-dashboard'; Path = '/staff/dashboard' }, @{ Name = 'staff-pos'; Path = '/staff/pos' },
    @{ Name = 'staff-online-orders'; Path = '/staff/orders' }, @{ Name = 'staff-customers'; Path = '/staff/customers' },
    @{ Name = 'shop-home'; Path = '/shop' }, @{ Name = 'product-catalog'; Path = '/shop/products' },
    @{ Name = 'product-details'; Path = '/shop/product' }, @{ Name = 'shopping-cart'; Path = '/shop/cart' },
    @{ Name = 'checkout'; Path = '/shop/checkout' }, @{ Name = 'order-tracking'; Path = '/shop/track' },
    @{ Name = 'order-history'; Path = '/shop/orders' }
)
$viewports = @(@{ Name = '1920x1080'; Width = 1920; Height = 1080 }, @{ Name = '1440x900'; Width = 1440; Height = 900 }, @{ Name = '1280x800'; Width = 1280; Height = 800 })
$selectedScreens = $screens | Select-Object -Skip $Offset -First $Limit

Start-Process -FilePath $chromePath -WindowStyle Hidden -ArgumentList @(
    '--headless=new', '--disable-gpu', '--no-first-run', '--disable-extensions',
    '--remote-debugging-port=9231', "--user-data-dir=$profilePath", 'http://127.0.0.1:8009/login'
)
$target = $null
for ($attempt = 0; $attempt -lt 30 -and $null -eq $target; $attempt++) {
    try { $target = (Invoke-RestMethod -Uri 'http://127.0.0.1:9231/json/list' -TimeoutSec 2 | Where-Object { $_.type -eq 'page' } | Select-Object -First 1) } catch {}
    if ($null -eq $target) { Start-Sleep -Milliseconds 250 }
}
if ($null -eq $target) { throw 'Chrome remote debugging endpoint did not start.' }

$script:cdpSocket = New-Object System.Net.WebSockets.ClientWebSocket
$webSocketUrl = [string](($target | Select-Object -First 1).webSocketDebuggerUrl)
$script:cdpSocket.ConnectAsync([Uri]::new($webSocketUrl), [Threading.CancellationToken]::None).GetAwaiter().GetResult()
$script:cdpId = 0
$script:pageLoaded = $false
$script:browserIssues = [System.Collections.Generic.List[string]]::new()

function Receive-CdpMessage {
    $buffer = New-Object byte[] 65536
    $messageText = ''
    do {
        $segment = [ArraySegment[byte]]::new($buffer)
        $received = $script:cdpSocket.ReceiveAsync($segment, [Threading.CancellationToken]::None).GetAwaiter().GetResult()
        $messageText += [Text.Encoding]::UTF8.GetString($buffer, 0, $received.Count)
    } while (-not $received.EndOfMessage)
    $message = $messageText | ConvertFrom-Json
    if ($message.method -eq 'Page.loadEventFired') { $script:pageLoaded = $true }
    if ($message.method -eq 'Runtime.exceptionThrown') { $script:browserIssues.Add(('JS exception: ' + $message.params.exceptionDetails.text)) }
    if ($message.method -eq 'Log.entryAdded' -and $message.params.entry.level -eq 'error') { $script:browserIssues.Add(('Console error: ' + $message.params.entry.text)) }
    if ($message.method -eq 'Network.responseReceived' -and [int]$message.params.response.status -ge 400) { $script:browserIssues.Add(('HTTP ' + $message.params.response.status + ' ' + $message.params.response.url)) }
    if ($message.method -eq 'Network.loadingFailed' -and -not $message.params.canceled) { $script:browserIssues.Add(('Request failed: ' + $message.params.errorText)) }
    return $message
}

function Send-CdpCommand([string]$Method, [hashtable]$Parameters = @{}) {
    $script:cdpId++
    $commandId = $script:cdpId
    $payload = @{ id = $commandId; method = $Method; params = $Parameters } | ConvertTo-Json -Compress -Depth 12
    $bytes = [Text.Encoding]::UTF8.GetBytes($payload)
    $segment = [ArraySegment[byte]]::new($bytes)
    $script:cdpSocket.SendAsync($segment, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, [Threading.CancellationToken]::None).GetAwaiter().GetResult()
    while ($true) {
        $message = Receive-CdpMessage
        if ($message.id -eq $commandId) { return $message }
    }
}

Send-CdpCommand 'Page.enable' | Out-Null
Send-CdpCommand 'Runtime.enable' | Out-Null
Send-CdpCommand 'Log.enable' | Out-Null
Send-CdpCommand 'Network.enable' | Out-Null

foreach ($viewport in $viewports) {
    Send-CdpCommand 'Emulation.setDeviceMetricsOverride' @{ width = $viewport.Width; height = $viewport.Height; deviceScaleFactor = 1; mobile = $false } | Out-Null
    foreach ($screen in $selectedScreens) {
        $script:pageLoaded = $false
        $url = 'http://127.0.0.1:8009' + $screen.Path
        Send-CdpCommand 'Page.navigate' @{ url = $url } | Out-Null
        $loadDeadline = [DateTime]::UtcNow.AddSeconds(12)
        while (-not $script:pageLoaded -and [DateTime]::UtcNow -lt $loadDeadline) { Receive-CdpMessage | Out-Null }
        Send-CdpCommand 'Runtime.evaluate' @{ expression = 'document.fonts.ready.then(() => true)'; awaitPromise = $true; returnByValue = $true } | Out-Null
        Send-CdpCommand 'Runtime.evaluate' @{ expression = 'window.scrollTo(0,0)'; returnByValue = $true } | Out-Null
        $shot = Send-CdpCommand 'Page.captureScreenshot' @{ format = 'png'; fromSurface = $true; captureBeyondViewport = $false }
        $filePath = Join-Path $captureRoot ($screen.Name + '-' + $viewport.Name + '.png')
        [IO.File]::WriteAllBytes($filePath, [Convert]::FromBase64String($shot.result.data))
    }
}

$script:cdpSocket.CloseAsync([System.Net.WebSockets.WebSocketCloseStatus]::NormalClosure, 'done', [Threading.CancellationToken]::None).GetAwaiter().GetResult()
if ($script:browserIssues.Count -gt 0) { $script:browserIssues | Set-Content -LiteralPath $errorLog -Encoding utf8 }
else { 'No console errors, JavaScript exceptions, or failed HTTP requests.' | Set-Content -LiteralPath $errorLog -Encoding utf8 }
Get-ChildItem -LiteralPath $captureRoot -Filter '*.png' | Measure-Object | Select-Object Count
