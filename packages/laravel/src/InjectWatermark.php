<?php

namespace Akhmadfabiyan\WebWatermark;

use Closure;
use Illuminate\Http\Request;

class InjectWatermark
{
    public function __construct(
        private ?string $token = null,
        private ?string $author = null,
        private bool $console = true,
        private ?Closure $nonce = null, // returns the page's CSP nonce, if the app uses one
    ) {}

    public function handle(Request $request, Closure $next)
    {
        $response = $next($request);
        $console = $this->console && $this->author;

        if ((! $this->token && ! $console) || ! str_contains((string) $response->headers->get('Content-Type'), 'text/html')) {
            return $response;
        }

        $content = $response->getContent(); // false for streamed/file responses
        $pos = $content === false ? false : stripos($content, '</head>');
        if ($pos === false) {
            return $response;
        }

        $tag = '';

        if ($this->token) {
            $token = htmlspecialchars($this->token, ENT_QUOTES);
            $author = str_replace('--', '-', (string) $this->author); // "--" would end the HTML comment early
            $tag .= "<!-- Built by {$author} · dev-signature: {$token} -->\n<meta name=\"dev-signature\" content=\"{$token}\">\n";
        }

        if ($console) {
            $nonce = $this->nonce ? ($this->nonce)() : null;
            $attr = $nonce ? ' nonce="'.htmlspecialchars($nonce, ENT_QUOTES).'"' : '';
            // JSON_HEX_TAG escapes angle brackets so the author text can never close the script tag.
            $msg = json_encode('%cBuilt by '.$this->author, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE);
            $tag .= "<script{$attr}>console.log({$msg},'font-weight:bold')</script>\n";
        }

        return $response->setContent(substr_replace($content, $tag, $pos, 0));
    }
}
