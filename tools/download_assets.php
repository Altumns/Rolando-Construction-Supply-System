<?php
declare(strict_types=1);

$root = dirname(__DIR__);
$fontDir = $root . '/assets/fonts';
$imageDir = $root . '/assets/images';
$productDir = $imageDir . '/products';
foreach ([$fontDir, $imageDir, $productDir] as $dir) {
    if (!is_dir($dir)) mkdir($dir, 0777, true);
}

function downloadFile(string $url, string $destination): bool
{
    $handle = curl_init($url);
    $file = fopen($destination, 'wb');
    curl_setopt_array($handle, [
        CURLOPT_FILE => $file,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_MAXREDIRS => 5,
        CURLOPT_CONNECTTIMEOUT => 15,
        CURLOPT_TIMEOUT => 45,
        CURLOPT_USERAGENT => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/136.0.0.0 Safari/537.36',
    ]);
    $success = curl_exec($handle) !== false && curl_getinfo($handle, CURLINFO_HTTP_CODE) < 400;
    curl_close($handle);
    fclose($file);
    if (!$success) @unlink($destination);
    return $success;
}

$images = json_decode(file_get_contents($root . '/tools/image-manifest.json'), true) ?: [];
$failed = [];
foreach ($images as $name => $url) {
    if (!downloadFile($url, $productDir . '/' . $name)) $failed[] = $name;
}
copy($root . '/logo.jpg', $imageDir . '/rcs-logo.jpg');

$fontsUrl = 'https://fonts.googleapis.com/css2?family=Lato:wght@400;700&family=Schibsted+Grotesk:wght@600;700&family=Source+Code+Pro:wght@600&display=swap';
$fontCss = file_get_contents($fontsUrl, false, stream_context_create(['http' => ['header' => "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/136.0.0.0 Safari/537.36\r\n"]]));
$faceNames = [
    'Lato|400' => 'lato-latin-400.woff2',
    'Lato|700' => 'lato-latin-700.woff2',
    'Schibsted Grotesk|600' => 'schibsted-latin-600.woff2',
    'Schibsted Grotesk|700' => 'schibsted-latin-700.woff2',
    'Source Code Pro|600' => 'sourcecode-latin-600.woff2',
];
$faces = [];
if ($fontCss !== false && preg_match_all('/\/\*\s*latin\s*\*\/\s*@font-face\s*\{([^}]+)\}/is', $fontCss, $matches)) {
    foreach ($matches[1] as $face) {
        preg_match('/font-family:\s*[\'"]([^\'"]+)/i', $face, $family);
        preg_match('/font-weight:\s*([^;]+)/i', $face, $weight);
        preg_match('/src:\s*url\(([^)]+)\)/i', $face, $source);
        $key = trim($family[1] ?? '') . '|' . trim($weight[1] ?? '');
        if (isset($faceNames[$key]) && isset($source[1])) $faces[$key] = trim($source[1], " '\"");
    }
}
foreach ($faceNames as $key => $name) {
    if (!isset($faces[$key]) || !downloadFile($faces[$key], $fontDir . '/' . $name)) $failed[] = $name;
}

$symbolsCss = file_get_contents('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block', false, stream_context_create(['http' => ['header' => "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/136.0.0.0 Safari/537.36\r\n"]]));
if ($symbolsCss !== false && preg_match('/src:\s*url\(([^)]+)\)/i', $symbolsCss, $symbolsUrl)) {
    if (!downloadFile(trim($symbolsUrl[1], " '\""), $fontDir . '/material-symbols-outlined.woff2')) $failed[] = 'material-symbols-outlined.woff2';
} else {
    $failed[] = 'material-symbols-outlined.woff2';
}

fwrite(STDOUT, 'Images: ' . (count($images) - count(array_intersect(array_keys($images), $failed))) . '/' . count($images) . '; fonts downloaded: ' . (count($faceNames) + 1 - count(array_diff($failed, array_keys($images)))) . PHP_EOL);
if ($failed) {
    fwrite(STDERR, 'Failed assets: ' . implode(', ', $failed) . PHP_EOL);
    exit(1);
}
