<?php

use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;

// Reload the published figures when database/data/salary-data.json has changed since the last load.
// Runs on every start, so it stays cheap when nothing changed: one lookup instead of a full reseed.
// The fingerprint lives in the database, not on disk, because a free host's disk is wiped on every restart.
Artisan::command('data:sync {--force : Reload even if the file is unchanged}', function () {
    $hash = hash_file('sha256', database_path('data/salary-data.json'));
    $store = Cache::store('database');

    if (! $this->option('force') && $store->get('salary-data-hash') === $hash) {
        $this->info('Salary data unchanged; nothing to load.');

        return;
    }

    $this->call('db:seed', ['--class' => DatabaseSeeder::class, '--force' => true]);
    $store->forever('salary-data-hash', $hash);
})->purpose('Load the published salary figures if they changed');
