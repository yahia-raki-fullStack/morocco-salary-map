<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sources', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->string('name');
            $table->string('publisher');
            $table->string('url', 500);
            $table->date('published_on')->nullable();
            $table->enum('basis', ['gross', 'net', 'expectation', 'unspecified']);
            $table->enum('reliability', ['high', 'medium', 'low']);
            $table->text('note')->nullable();
            $table->timestamps();
        });

        Schema::create('sectors', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->string('name');
            $table->timestamps();
        });

        // A salary figure for one role, from one source. Which columns are filled depends on what the source publishes.
        Schema::create('benchmarks', function (Blueprint $table) {
            $table->id();
            $table->string('role');
            $table->foreignId('sector_id')->constrained()->cascadeOnDelete();
            $table->foreignId('source_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('min')->nullable();
            $table->unsignedInteger('max')->nullable();
            $table->unsignedInteger('median')->nullable();
            $table->unsignedInteger('q1')->nullable();
            $table->unsignedInteger('q3')->nullable();
            $table->unsignedInteger('average')->nullable();
            $table->unsignedInteger('sample')->nullable();
            $table->string('experience')->nullable();
            $table->timestamps();
            $table->index('role');
        });

        Schema::create('sector_stats', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sector_id')->constrained()->cascadeOnDelete();
            $table->foreignId('source_id')->constrained()->cascadeOnDelete();
            $table->string('label');
            $table->unsignedInteger('min')->nullable();
            $table->unsignedInteger('max')->nullable();
            $table->unsignedInteger('median')->nullable();
            $table->unsignedInteger('q1')->nullable();
            $table->unsignedInteger('q3')->nullable();
            $table->unsignedInteger('managers_median')->nullable();
            $table->unsignedInteger('sample')->nullable();
            $table->timestamps();
        });

        Schema::create('cities', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->string('region');
            $table->decimal('lat', 8, 5);
            $table->decimal('lng', 8, 5);
            // Difference from the national average, in percent, as published by the source.
            $table->smallInteger('index_min')->nullable();
            $table->smallInteger('index_max')->nullable();
            $table->foreignId('source_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('stats', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->string('label');
            $table->decimal('value', 12, 2);
            $table->string('unit');
            $table->string('note')->nullable();
            $table->foreignId('source_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
        });

        Schema::create('age_groups', function (Blueprint $table) {
            $table->id();
            $table->string('label');
            $table->unsignedTinyInteger('position');
            $table->unsignedInteger('average');
            $table->unsignedInteger('median');
            $table->unsignedInteger('p10');
            $table->unsignedInteger('p25');
            $table->unsignedInteger('p75');
            $table->unsignedInteger('p90');
            $table->foreignId('source_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
        });

        // Anonymous submissions from visitors. No name, email or IP is stored.
        Schema::create('submissions', function (Blueprint $table) {
            $table->id();
            $table->string('role', 80);
            $table->foreignId('sector_id')->constrained()->cascadeOnDelete();
            $table->foreignId('city_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('experience_years');
            $table->unsignedInteger('monthly_gross');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['submissions', 'age_groups', 'stats', 'cities', 'sector_stats', 'benchmarks', 'sectors', 'sources'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
