<?php

// Which sites may call the API from a browser. Locally the page and the API share one address, so this
// does not apply. Online the page is on GitHub Pages and the API on Render: set CORS_ALLOWED_ORIGINS to
// the page's origin, for example https://yahia-raki-fullstack.github.io
return [
    'paths' => ['api/*'],
    'allowed_methods' => ['GET', 'POST'],
    'allowed_origins' => explode(',', env('CORS_ALLOWED_ORIGINS', '*')),
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['Accept', 'Content-Type'],
    'exposed_headers' => [],
    'max_age' => 86400,
    'supports_credentials' => false,
];
