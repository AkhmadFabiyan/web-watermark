<?php

return [
    // Default token works with zero setup. Optional per-project token: node cli/watermark.mjs sign ... -> WATERMARK_TOKEN
    'token' => env('WATERMARK_TOKEN', 'eyJ2IjoxLCJhdXRob3IiOiJBa2htYWQgRmFiaXlhbiBBLk0uTSIsInByb2plY3QiOiJkZWZhdWx0IiwiY2xpZW50IjoiYWtobWFkZmFiaXlhbi5jb20iLCJpc3N1ZWQiOiIyMDI2LTExLTI5In0.0Ddg5CfNhpSd0uBawYos9sC0ANcj4LvdobhHZAL6MrTKJFX3vSmVvJDwpLNKc8KrwpwlVUdF1QLidTGvjFP5DA'),
    'author' => env('WATERMARK_AUTHOR', 'Akhmad Fabiyan A.M.M (akhmadfabiyan.com)'),
    // Inline <script> that prints "Built by {author}" in the browser console.
    'console' => env('WATERMARK_CONSOLE', true),
    // Adds a generated og:image (logo + name + description, theme-color background) only when the page has none.
    'og' => env('WATERMARK_OG', true),
];
