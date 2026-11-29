<?php
// Run from repo root: composer install && php -d zend.assertions=1 -d assert.exception=1 packages/laravel/tests/smoke.php

require __DIR__.'/../../../vendor/autoload.php';

use Akhmadfabiyan\WebWatermark\InjectWatermark;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

$run = fn ($mw, $body, $type = 'text/html; charset=UTF-8') => $mw->handle(
    Request::create('/'),
    fn () => new Response($body, 200, ['Content-Type' => $type])
)->getContent();

$mw = new InjectWatermark('abc.def', 'Dev -- Name', false);
$html = $run($mw, '<html><HEAD><title>x</title></HEAD><body></body></html>');

assert(str_contains($html, '<meta name="dev-signature" content="abc.def">'));
assert(str_contains($html, 'dev-signature: abc.def -->'));
assert(! str_contains($html, 'Dev -- Name'), 'author must not break the comment');
assert(strpos($html, 'dev-signature') < stripos($html, '</head>'));
assert(! str_contains($html, '<script'), 'console can be turned off');

$withConsole = $run(new InjectWatermark('abc.def', 'Dev</script><b>', true, fn () => 'n0nce'), '<head></head>');
assert(str_contains($withConsole, '<script nonce="n0nce">console.log("%cBuilt by Dev'));
assert(substr_count(strstr($withConsole, '<script'), '</script>') === 1, 'author must not close the script tag');
assert(str_contains($run(new InjectWatermark('abc.def', 'Dev', true), '<head></head>'), '<script>console.log('));
assert($run($mw, '{"a":1}', 'application/json') === '{"a":1}');
assert($run(new InjectWatermark(null), '<head></head>') === '<head></head>');

// No token, no env: console still runs (default on), no meta/comment.
$consoleOnly = $run(new InjectWatermark(null, 'Dev'), '<head></head>');
assert(str_contains($consoleOnly, '<script>console.log("%cBuilt by Dev"'));
assert(! str_contains($consoleOnly, 'dev-signature'));

// --- OG image: only when the page has none ---
use Akhmadfabiyan\WebWatermark\OgImage;

$page = '<html><head><title>Home - Toko Kopi</title>
<meta name="description" content="Kopi lokal sangrai harian, kirim ke seluruh Indonesia.">
<meta name="theme-color" content="#7c2d12">
<link rel="icon" href="/favicon.ico"><link rel="apple-touch-icon" href="/img/logo.png?v=2">
</head><body></body></html>';

assert(OgImage::site(str_replace('</head>', '<meta property="og:image" content="/x.png"></head>', $page)) === null, 'existing OG is never replaced');
assert(OgImage::site($page, 'Laravel') === ['n' => 'Home - Toko Kopi', 'd' => 'Kopi lokal sangrai harian, kirim ke seluruh Indonesia.', 'c' => '#7c2d12', 'l' => '/img/logo.png?v=2']);
assert(OgImage::site($page, 'Toko Kopi Nusantara')['n'] === 'Toko Kopi Nusantara', 'APP_NAME beats <title>');
assert(OgImage::site('<head><meta property="og:site_name" content="Brand"><meta name="theme-color" content="red"><link rel="icon" href="/f.svg"></head>', 'App') === ['n' => 'Brand'], 'og:site_name wins; invalid color and svg logo dropped');

$png = OgImage::png('Toko Kopi Nusantara', 'Kopi lokal sangrai harian.');
assert(array_slice(getimagesizefromstring($png), 0, 2) === [1200, 630] && getimagesizefromstring($png)['mime'] === 'image/png');

$withOg = fn ($html) => $run(new InjectWatermark(null, null, false, null, fn ($h) => OgImage::site($h) ? 'https://klien.test/_watermark/og?n=A&signature=x' : null), $html);
$out = $withOg($page);
assert(str_contains($out, '<meta property="og:image" content="https://klien.test/_watermark/og?n=A&amp;signature=x">'));
assert(str_contains($out, '<meta name="twitter:card" content="summary_large_image">'));
$has = str_replace('</head>', '<meta property="og:image" content="/mine.png"><meta name="twitter:card" content="summary"></head>', $page);
assert($withOg($has) === $has, 'page with its own OG is left untouched');

// Sample renders for a visual check: OG_OUT=<dir> php ... smoke.php [logo.png]
if ($dir = getenv('OG_OUT')) {
    file_put_contents("$dir/og-dark-logo.png", OgImage::png('Toko Kopi Nusantara', 'Kopi lokal sangrai harian dari petani Gayo, Toraja, dan Flores. Dikirim segar ke seluruh Indonesia dalam 24 jam setelah disangrai, dengan garansi uang kembali.', '#7c2d12', $argv[1] ?? null));
    file_put_contents("$dir/og-light-initial.png", OgImage::png('Klinik Gigi Senyum', 'Perawatan gigi keluarga, scaling, dan behel transparan.', '#f1f5f9'));
    file_put_contents("$dir/og-default.png", OgImage::png('PT Klien Sejahtera'));
}

echo "OK\n";
