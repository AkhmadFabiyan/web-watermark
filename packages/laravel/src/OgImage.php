<?php

namespace Akhmadfabiyan\WebWatermark;

use Illuminate\Http\Request;
use Illuminate\Http\Response;

/** 1200x630 Open Graph image (logo + name + offering) for pages that have none. */
class OgImage
{
    public const DEFAULT_COLOR = '#0f172a';

    private const FONT = __DIR__.'/../resources/Geist-Regular.ttf';

    /** Site info read from the rendered page, or null when the page already has an og:image. */
    public static function site(string $html, ?string $appName = null): ?array
    {
        $doc = new \DOMDocument;
        @$doc->loadHTML('<?xml encoding="UTF-8">'.$html, LIBXML_NOERROR | LIBXML_NOWARNING);
        $x = new \DOMXPath($doc);
        $meta = fn (string $k) => trim((string) $x->evaluate("string(//meta[@property='$k' or @name='$k'][1]/@content)"));

        if ($meta('og:image') !== '') {
            return null;
        }

        $logo = '';
        foreach (["//link[contains(@rel,'apple-touch-icon')]/@href", "//link[contains(@rel,'icon')]/@href"] as $query) {
            foreach ($x->query($query) as $href) {
                if (! $logo && preg_match('/\.(png|jpe?g|gif|webp)(\?|$)/i', $href->value)) {
                    $logo = $href->value; // GD can't read .ico/.svg, those fall back to an initial badge
                }
            }
        }

        $name = $meta('og:site_name')
            ?: ($appName && $appName !== 'Laravel' ? $appName : '')
            ?: trim((string) $x->evaluate('string(//title)'));
        $color = $meta('theme-color');

        return array_filter([
            'n' => mb_substr($name, 0, 80),
            'd' => mb_substr($meta('description') ?: $meta('og:description'), 0, 200),
            'c' => self::isColor($color) ? $color : '',
            'l' => $logo,
        ]);
    }

    public function __invoke(Request $request): Response
    {
        $color = (string) $request->query('c');

        return new Response(self::png(
            (string) ($request->query('n') ?: $request->getHost()),
            (string) $request->query('d', ''),
            self::isColor($color) ? $color : self::DEFAULT_COLOR,
            self::publicFile((string) $request->query('l', '')),
        ), 200, ['Content-Type' => 'image/png', 'Cache-Control' => 'public, max-age=604800']);
    }

    public static function png(string $name, string $desc = '', string $color = self::DEFAULT_COLOR, ?string $logoFile = null): string
    {
        [$w, $h, $pad, $box] = [1200, 630, 90, 150];
        $img = imagecreatetruecolor($w, $h);
        [$r, $g, $b] = self::rgb($color);
        imagefill($img, 0, 0, imagecolorallocate($img, $r, $g, $b));

        $fg = (0.299 * $r + 0.587 * $g + 0.114 * $b) / 255 > 0.6 ? [17, 24, 39] : [255, 255, 255]; // readable on the theme color
        $text = imagecolorallocate($img, ...$fg);
        $muted = imagecolorallocatealpha($img, $fg[0], $fg[1], $fg[2], 30);
        imagefilledellipse($img, 1130, 80, 560, 560, imagecolorallocatealpha($img, $fg[0], $fg[1], $fg[2], 118));

        $lines = self::wrap($desc, 30, $w - 2 * $pad, 3);
        $top = intdiv($h - ($box + 120 + ($lines ? 24 + count($lines) * 46 : 0)), 2); // center the block vertically

        $logo = $logoFile ? @imagecreatefromstring((string) file_get_contents($logoFile)) : false;
        if ($logo) {
            $scale = min($box / imagesx($logo), $box / imagesy($logo));
            [$lw, $lh] = [(int) (imagesx($logo) * $scale), (int) (imagesy($logo) * $scale)];
            imagecopyresampled($img, $logo, $pad, (int) ($top + ($box - $lh) / 2), 0, 0, $lw, $lh, imagesx($logo), imagesy($logo));
        } else {
            imagefilledellipse($img, $pad + $box / 2, $top + $box / 2, $box, $box, $text);
            $initial = mb_strtoupper(mb_substr($name, 0, 1));
            $iw = self::width($initial, 72);
            imagettftext($img, 72, 0, (int) ($pad + ($box - $iw) / 2), $top + $box / 2 + 36, imagecolorallocate($img, $r, $g, $b), self::FONT, $initial);
        }

        $size = 64;
        while ($size > 36 && self::width($name, $size) > $w - 2 * $pad) {
            $size -= 4;
        }
        foreach ([[0, 0], [1, 0], [0, 1], [1, 1]] as [$dx, $dy]) { // faux bold: only the regular weight is bundled
            imagettftext($img, $size, 0, $pad + $dx, $top + $box + 100 + $dy, $text, self::FONT, $name);
        }

        foreach ($lines as $i => $line) {
            imagettftext($img, 30, 0, $pad, $top + $box + 170 + $i * 46, $muted, self::FONT, $line);
        }

        ob_start();
        imagepng($img);

        return (string) ob_get_clean();
    }

    private static function wrap(string $text, int $size, int $max, int $lines): array
    {
        $out = [];
        foreach (preg_split('/\s+/u', trim($text), -1, PREG_SPLIT_NO_EMPTY) as $word) {
            $last = count($out) - 1;
            if ($last >= 0 && self::width($out[$last].' '.$word, $size) <= $max) {
                $out[$last] .= ' '.$word;
            } else {
                $out[] = $word; // shortcut: a single word wider than the image overflows; fine for real descriptions
            }
        }
        if (count($out) > $lines) {
            $out = array_slice($out, 0, $lines);
            while (self::width($out[$lines - 1].'…', $size) > $max) {
                $out[$lines - 1] = mb_substr($out[$lines - 1], 0, -1);
            }
            $out[$lines - 1] = rtrim($out[$lines - 1]).'…';
        }

        return $out;
    }

    private static function width(string $s, int $size): int
    {
        $box = imagettfbbox($size, 0, self::FONT, $s);

        return $box[2] - $box[0];
    }

    private static function rgb(string $hex): array
    {
        $hex = ltrim($hex, '#');

        return array_map('hexdec', str_split(strlen($hex) === 3 ? preg_replace('/(.)/', '$1$1', $hex) : $hex, 2));
    }

    private static function isColor(string $c): bool
    {
        return (bool) preg_match('/^#([0-9a-f]{3}|[0-9a-f]{6})$/i', $c);
    }

    /** Logo must be a file inside public/: no remote fetches, no path traversal. */
    private static function publicFile(string $url): ?string
    {
        $path = parse_url($url, PHP_URL_PATH);
        $root = $path && function_exists('public_path') ? realpath(public_path()) : false;
        $file = $root ? realpath($root.DIRECTORY_SEPARATOR.ltrim(rawurldecode($path), '/')) : false;

        return $file && str_starts_with($file, $root.DIRECTORY_SEPARATOR) && is_file($file) ? $file : null;
    }
}
