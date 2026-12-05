param(
    [int]$Offset = 0,
    [int]$Limit = 7,
    [string]$Viewport = '1920,1080'
)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$screenshotRoot = Join-Path $projectRoot 'outputs\screenshots\full-ui'
$chromePath = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
New-Item -ItemType Directory -Force -Path $screenshotRoot | Out-Null

$screens = @(
    @{ Name = 'login'; Path = '/login' },
    @{ Name = 'forgot-password'; Path = '/forgot-password' },
    @{ Name = 'reset-password'; Path = '/reset-password' },
    @{ Name = 'owner-dashboard'; Path = '/owner/dashboard' },
    @{ Name = 'owner-inventory'; Path = '/owner/inventory' },
    @{ Name = 'owner-stock-in'; Path = '/owner/stock-in' },
    @{ Name = 'owner-stock-out'; Path = '/owner/stock-out' },
    @{ Name = 'owner-adjust-stock'; Path = '/owner/adjust-stock' },
    @{ Name = 'owner-low-stock'; Path = '/owner/low-stock' },
    @{ Name = 'owner-stock-counts'; Path = '/owner/stock-counts' },
    @{ Name = 'staff-dashboard'; Path = '/staff/dashboard' },
    @{ Name = 'staff-pos'; Path = '/staff/pos' },
    @{ Name = 'staff-online-orders'; Path = '/staff/orders' },
    @{ Name = 'staff-customers'; Path = '/staff/customers' },
    @{ Name = 'shop-home'; Path = '/shop' },
    @{ Name = 'product-catalog'; Path = '/shop/products' },
    @{ Name = 'product-details'; Path = '/shop/product' },
    @{ Name = 'shopping-cart'; Path = '/shop/cart' },
    @{ Name = 'checkout'; Path = '/shop/checkout' },
    @{ Name = 'order-tracking'; Path = '/shop/track' },
    @{ Name = 'order-history'; Path = '/shop/orders' }
)
$sizeName = $Viewport.Replace(',', 'x')
foreach ($screen in ($screens | Select-Object -Skip $Offset -First $Limit)) {
    $screenshotPath = Join-Path $screenshotRoot ($screen.Name + '-' + $sizeName + '.png')
    if (Test-Path -LiteralPath $screenshotPath) { continue }
    $url = 'http://127.0.0.1:8009' + $screen.Path
    & $chromePath --headless=new --disable-gpu --no-first-run --disable-extensions --hide-scrollbars "--window-size=$Viewport" "--screenshot=$screenshotPath" $url | Out-Null
}

Get-ChildItem -LiteralPath $screenshotRoot -Filter '*.png' | Measure-Object | Select-Object Count
