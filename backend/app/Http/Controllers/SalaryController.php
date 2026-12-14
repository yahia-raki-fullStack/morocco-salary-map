<?php

namespace App\Http\Controllers;

use App\Models\AgeGroup;
use App\Models\Benchmark;
use App\Models\City;
use App\Models\Sector;
use App\Models\Source;
use App\Models\Stat;
use App\Models\Submission;
use Illuminate\Http\JsonResponse;

class SalaryController extends Controller
{
    /** A city shows a community median only once this many people have answered, so no single answer can be read back. */
    public const MIN_SUBMISSIONS_FOR_MEDIAN = 3;

    public function overview(): JsonResponse
    {
        $stats = Stat::with('source:id,key')->get()->mapWithKeys(fn (Stat $s) => [$s->key => [
            'label' => $s->label,
            'value' => $s->value,
            'unit' => $s->unit,
            'note' => $s->note,
            'source' => $s->source->key,
        ]]);

        $ageGroups = AgeGroup::with('source:id,key')->orderBy('position')->get()->map(fn (AgeGroup $g) => [
            ...$g->only(['label', 'average', 'median', 'p10', 'p25', 'p75', 'p90']),
            'source' => $g->source->key,
        ]);

        return response()->json([
            'stats' => $stats,
            'age_groups' => $ageGroups,
            'sources' => Source::orderByRaw("FIELD(reliability, 'high', 'medium', 'low')")->get()
                ->map(fn (Source $s) => $s->only(['key', 'name', 'publisher', 'url', 'published_on', 'basis', 'reliability', 'note'])),
            'counts' => [
                'benchmarks' => Benchmark::count(),
                'roles' => Benchmark::distinct()->count('role'),
                'sectors' => Sector::count(),
                'cities' => City::count(),
                'submissions' => Submission::count(),
            ],
        ]);
    }

    public function sectors(): JsonResponse
    {
        $sectors = Sector::withCount('benchmarks')->with('stats.source:id,key')->orderBy('name')->get();

        return response()->json($sectors->map(fn (Sector $s) => [
            'key' => $s->key,
            'name' => $s->name,
            'benchmark_count' => $s->benchmarks_count,
            'stats' => $s->stats->map(fn ($st) => [
                ...$st->only(['label', 'median', 'q1', 'q3', 'min', 'max', 'managers_median', 'sample']),
                'source' => $st->source->key,
            ]),
        ]));
    }

    public function benchmarks(): JsonResponse
    {
        $rows = Benchmark::with(['sector:id,key,name', 'source:id,key'])->orderBy('role')->get();

        return response()->json($rows->map(fn (Benchmark $b) => [
            ...$b->only(['id', 'role', 'min', 'max', 'median', 'q1', 'q3', 'average', 'sample', 'experience']),
            'sector' => ['key' => $b->sector->key, 'name' => $b->sector->name],
            'source' => $b->source->key,
        ]));
    }

    public function cities(): JsonResponse
    {
        $average = (float) (Stat::where('key', 'national_average')->value('value') ?? 0);
        $byCity = Submission::get(['city_id', 'monthly_gross'])->groupBy('city_id');

        $cities = City::with('source:id,key')->orderByDesc('index_max')->orderBy('name')->get();

        return response()->json($cities->map(function (City $c) use ($average, $byCity) {
            $values = ($byCity[$c->id] ?? collect())->pluck('monthly_gross')->sort()->values();
            $count = $values->count();

            return [
                ...$c->only(['slug', 'name', 'region', 'lat', 'lng', 'index_min', 'index_max']),
                'source' => $c->source?->key,
                // Our estimate: the national average moved by the city's published difference from it.
                'estimate_min' => $c->index_min === null ? null : (int) round($average * (1 + $c->index_min / 100), -1),
                'estimate_max' => $c->index_max === null ? null : (int) round($average * (1 + $c->index_max / 100), -1),
                'submissions' => [
                    'count' => $count,
                    'median' => $count >= self::MIN_SUBMISSIONS_FOR_MEDIAN ? (int) $values->median() : null,
                ],
            ];
        }));
    }
}
