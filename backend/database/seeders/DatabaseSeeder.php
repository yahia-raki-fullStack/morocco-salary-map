<?php

namespace Database\Seeders;

use App\Models\AgeGroup;
use App\Models\Benchmark;
use App\Models\City;
use App\Models\Sector;
use App\Models\SectorStat;
use App\Models\Source;
use App\Models\Stat;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Loads the public salary figures from database/data/salary-data.json.
 * Safe to run again: reference data is replaced, visitor submissions are kept.
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $data = json_decode(
            file_get_contents(database_path('data/salary-data.json')),
            true,
            flags: JSON_THROW_ON_ERROR,
        );

        DB::transaction(function () use ($data) {
            Benchmark::query()->delete();
            SectorStat::query()->delete();
            AgeGroup::query()->delete();
            Stat::query()->delete();

            $sources = [];
            foreach ($data['sources'] as $s) {
                $sources[$s['key']] = Source::updateOrCreate(['key' => $s['key']], $s)->id;
            }

            $sectors = [];
            foreach ($data['sectors'] as $s) {
                $sectors[$s['key']] = Sector::updateOrCreate(['key' => $s['key']], $s)->id;
            }

            foreach ($data['stats'] as $s) {
                Stat::create([
                    'key' => $s['key'],
                    'label' => $s['label'],
                    'value' => $s['value'],
                    'unit' => $s['unit'],
                    'note' => $s['note'] ?? null,
                    'source_id' => $sources[$s['source']],
                ]);
            }

            foreach ($data['age_groups'] as $i => $g) {
                AgeGroup::create([
                    ...collect($g)->only(['label', 'average', 'median', 'p10', 'p25', 'p75', 'p90'])->all(),
                    'position' => $i,
                    'source_id' => $sources[$g['source']],
                ]);
            }

            foreach ($data['cities'] as $c) {
                City::updateOrCreate(['slug' => $c['slug']], [
                    'name' => $c['name'],
                    'region' => $c['region'],
                    'lat' => $c['lat'],
                    'lng' => $c['lng'],
                    'index_min' => $c['index_min'] ?? null,
                    'index_max' => $c['index_max'] ?? null,
                    'source_id' => isset($c['source']) ? $sources[$c['source']] : null,
                ]);
            }

            $figures = ['min', 'max', 'median', 'q1', 'q3', 'sample'];

            foreach ($data['sector_stats'] as $s) {
                SectorStat::create([
                    ...collect($s)->only([...$figures, 'label', 'managers_median'])->all(),
                    'sector_id' => $sectors[$s['sector']],
                    'source_id' => $sources[$s['source']],
                ]);
            }

            foreach ($data['benchmarks'] as $b) {
                Benchmark::create([
                    ...collect($b)->only([...$figures, 'role', 'average', 'experience'])->all(),
                    'sector_id' => $sectors[$b['sector']],
                    'source_id' => $sources[$b['source']],
                ]);
            }
        });
    }
}
