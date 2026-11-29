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

echo "OK\n";
