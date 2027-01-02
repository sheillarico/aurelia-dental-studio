<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\User;

class UserPolicy
{
    public function viewOwn(User $actor, User $target): bool
    {
        return $actor->is_active && ($actor->id === $target->id || $actor->role === UserRole::Owner);
    }

    public function updateOwnLoginProfile(User $actor, User $target): bool
    {
        return $actor->is_active && $actor->id === $target->id;
    }

    public function manageStaff(User $actor): bool
    {
        return $actor->is_active && $actor->role === UserRole::Owner;
    }

    public function accessBranch(User $actor, int $branchId): bool
    {
        return $actor->canAccessBranch($branchId);
    }
}
