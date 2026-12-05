<?php
declare(strict_types=1);

$root = dirname(__DIR__);
$files = glob($root . '/UI/*/code.html') ?: [];
$configSource = file_get_contents($root . '/UI/login_login/code.html');
preg_match('/<script id="tailwind-config">.*?<\/script>/is', $configSource, $configMatch);
$body = '';
foreach ($files as $file) {
    $source = file_get_contents($file);
    if (preg_match('/<body\b[^>]*>(.*?)<\/body>/is', $source, $match)) {
        $markup = preg_replace('/<script\b[^>]*>.*?<\/script>/is', '', $match[1]);
        $body .= preg_replace_callback('/<img\b([^>]*)>/i', static function (array $image): string {
            preg_match('/\bclass="([^"]*)"/i', $image[1], $class);
            return '<span class="' . htmlspecialchars($class[1] ?? '', ENT_QUOTES, 'UTF-8') . '"></span>';
        }, $markup) . "\n";
    }
}

$exportScript = <<<'JS'
<script>
setTimeout(function () {
  var css = '';
  Array.from(document.styleSheets).forEach(function (sheet) {
    try { Array.from(sheet.cssRules).forEach(function (rule) { css += rule.cssText + '\n'; }); } catch (error) {}
  });
  var payload = btoa(unescape(encodeURIComponent(css)));
  var request = new XMLHttpRequest();
  request.open('POST', '/tools/save-css.php?key=rcs-stage-1-local-export', false);
  request.setRequestHeader('Content-Type', 'text/plain');
  request.send(payload);
  document.getElementById('compiled-css').textContent = request.status + ' ' + request.responseText;
}, 10000);
</script>
JS;

$html = '<!doctype html><html><head><meta charset="utf-8"><script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>'
    . ($configMatch[0] ?? '') . '</head><body><div style="position:absolute;left:-20000px;top:0">' . $body
    . '</div><pre id="compiled-css"></pre>' . $exportScript . '</body></html>';
file_put_contents($root . '/tools/tailwind-export.html', $html);
fwrite(STDOUT, 'Prepared Tailwind extraction page from ' . count($files) . ' references.' . PHP_EOL);
