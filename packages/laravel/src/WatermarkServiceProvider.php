<?php

namespace Akhmadfabiyan\WebWatermark;

use Illuminate\Routing\Middleware\ValidateSignature;
use Illuminate\Support\ServiceProvider;

class WatermarkServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__.'/../config/watermark.php', 'watermark');

        $this->app->singleton(InjectWatermark::class, fn ($app) => new InjectWatermark(
            $app['config']['watermark.token'],
            $app['config']['watermark.author'],
            (bool) $app['config']['watermark.console'],
            fn () => class_exists(\Illuminate\Foundation\Vite::class) ? \Illuminate\Support\Facades\Vite::cspNonce() : null,
            $this->ogEnabled()
                ? fn (string $html) => ($site = OgImage::site($html, $app['config']['app.name'])) !== null
                    ? $app['url']->signedRoute('watermark.og', $site) // signed with APP_KEY so nobody can render arbitrary text on the client's domain
                    : null
                : null,
        ));
    }

    public function boot(): void
    {
        $this->publishes([__DIR__.'/../config/watermark.php' => config_path('watermark.php')], 'watermark-config');

        $this->app['router']->pushMiddlewareToGroup('web', InjectWatermark::class);

        if ($this->ogEnabled() && ! $this->app->routesAreCached()) {
            $this->app['router']->get('_watermark/og', OgImage::class)->middleware(ValidateSignature::class)->name('watermark.og');
        }
    }

    private function ogEnabled(): bool
    {
        return $this->app['config']['watermark.og'] && function_exists('imagettftext'); // needs GD with FreeType
    }
}
