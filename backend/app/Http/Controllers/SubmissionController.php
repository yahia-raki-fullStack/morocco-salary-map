<?php

namespace App\Http\Controllers;

use App\Models\City;
use App\Models\Sector;
use App\Models\Submission;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SubmissionController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'role' => ['required', 'string', 'min:2', 'max:80'],
            'sector' => ['required', 'string', 'exists:sectors,key'],
            'city' => ['required', 'string', 'exists:cities,slug'],
            'experience_years' => ['required', 'integer', 'between:0,50'],
            'monthly_gross' => ['required', 'integer', 'between:1000,500000'],
            // Honeypot: real visitors never see this field.
            'website' => ['nullable', 'prohibited'],
        ], [
            'website.prohibited' => 'Submission rejected.',
            'monthly_gross.between' => 'Enter a gross monthly salary between 1,000 and 500,000 MAD.',
        ]);

        $city = City::where('slug', $data['city'])->firstOrFail();

        Submission::create([
            'role' => trim(strip_tags($data['role'])),
            'sector_id' => Sector::where('key', $data['sector'])->value('id'),
            'city_id' => $city->id,
            'experience_years' => $data['experience_years'],
            'monthly_gross' => $data['monthly_gross'],
        ]);

        $count = $city->submissions()->count();
        $left = max(0, SalaryController::MIN_SUBMISSIONS_FOR_MEDIAN - $count);

        // The page writes its own message from count and needed, in the visitor's language; message stays for other clients.
        return response()->json([
            'count' => $count,
            'needed' => SalaryController::MIN_SUBMISSIONS_FOR_MEDIAN,
            'message' => $left > 0
                ? "Saved. {$city->name} needs {$left} more ".($left === 1 ? 'answer' : 'answers').' before its community median appears.'
                : "Saved. {$city->name} now has {$count} answers in its community median.",
        ], 201);
    }
}
