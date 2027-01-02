<?php

namespace App\Models;

use App\Enums\UserRole;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

// role, branch_id and is_active are intentionally NOT fillable: they are assigned
// explicitly by trusted provisioning/service code, never from request input.
#[Fillable(['name', 'email', 'phone', 'password', 'privacy_accepted_at'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'role' => UserRole::class,
            'branch_id' => 'integer',
            'is_active' => 'boolean',
            'privacy_accepted_at' => 'datetime',
        ];
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    public function branches(): BelongsToMany
    {
        return $this->belongsToMany(Branch::class, 'branch_dentist')->withTimestamps();
    }

    public function socialAccounts(): HasMany
    {
        return $this->hasMany(SocialAccount::class);
    }

    public function hasRole(UserRole ...$roles): bool
    {
        return in_array($this->role, $roles, true);
    }

    /**
     * Branch authorization derived only from this authenticated user record.
     */
    public function canAccessBranch(int $branchId): bool
    {
        if (! $this->is_active) {
            return false;
        }

        return match ($this->role) {
            UserRole::Owner => true,
            UserRole::Staff => $this->branch_id !== null && (int) $this->branch_id === $branchId,
            UserRole::Dentist => $this->relationLoaded('branches')
                ? $this->branches->contains('id', $branchId)
                : $this->branches()->where('branches.id', $branchId)->exists(),
            UserRole::Patient => false,
        };
    }
}
