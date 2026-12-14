<?php

use App\Http\Controllers\SalaryController;
use App\Http\Controllers\SubmissionController;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:120,1')->group(function () {
    Route::get('/overview', [SalaryController::class, 'overview']);
    Route::get('/sectors', [SalaryController::class, 'sectors']);
    Route::get('/benchmarks', [SalaryController::class, 'benchmarks']);
    Route::get('/cities', [SalaryController::class, 'cities']);
});

// Limits are defined in AppServiceProvider: 5 a minute and 20 a day from one address.
Route::post('/submissions', [SubmissionController::class, 'store'])->middleware('throttle:submissions');
