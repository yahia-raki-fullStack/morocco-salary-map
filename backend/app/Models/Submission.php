<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Submission extends Model
{
    protected $fillable = ['role', 'sector_id', 'city_id', 'experience_years', 'monthly_gross'];
}
