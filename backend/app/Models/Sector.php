<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Sector extends Model
{
    protected $guarded = [];

    public function benchmarks(): HasMany
    {
        return $this->hasMany(Benchmark::class);
    }

    public function stats(): HasMany
    {
        return $this->hasMany(SectorStat::class);
    }
}
