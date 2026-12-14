<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Stat extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return ['value' => 'float'];
    }

    public function source(): BelongsTo
    {
        return $this->belongsTo(Source::class);
    }
}
