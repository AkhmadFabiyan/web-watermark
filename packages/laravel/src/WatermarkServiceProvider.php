<?php

namespace Akhmadfabiyan\WebWatermark;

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
        ));
    }

    public function boot(): void
    {
        $this->publishes([__DIR__.'/../config/watermark.php' => config_path('watermark.php')], 'watermark-config');

        $this->app['router']->pushMiddlewareToGroup('web', InjectWatermark::class);
    }
}
