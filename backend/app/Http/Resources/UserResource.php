<?php

namespace App\Http\Resources;

use App\Enums\UserRole;
use App\Models\Branch;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin User
 */
class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $role = $this->role instanceof UserRole ? $this->role : UserRole::from((string) $this->role);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $role->value,
            'branch_id' => $this->branch_id !== null ? (int) $this->branch_id : null,
            'branch' => $this->relationLoaded('branch') && $this->branch !== null ? [
                'id' => $this->branch->id,
                'name' => $this->branch->name,
            ] : null,
            'branches' => $this->relationLoaded('branches')
                ? $this->branches->map(fn (Branch $branch): array => [
                    'id' => $branch->id,
                    'name' => $branch->name,
                ])->values()->all()
                : [],
            'email_verified_at' => $this->email_verified_at?->toIso8601String(),
        ];
    }
}
