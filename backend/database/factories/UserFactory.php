<?php

namespace Database\Factories;

use App\Enums\UserRole;
use App\Models\Branch;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
            'role' => UserRole::Patient,
            'phone' => null,
            'branch_id' => null,
            'is_active' => true,
            'privacy_accepted_at' => now(),
        ];
    }

    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }

    public function patient(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => UserRole::Patient,
            'branch_id' => null,
        ]);
    }

    public function dentist(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => UserRole::Dentist,
            'branch_id' => null,
        ]);
    }

    public function staff(Branch|int|null $branch = null): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => UserRole::Staff,
            'branch_id' => $branch instanceof Branch ? $branch->id : ($branch ?? Branch::factory()),
        ]);
    }

    public function owner(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => UserRole::Owner,
            'branch_id' => null,
        ]);
    }

    public function inactive(): static
    {
        return $this->state(fn (array $attributes) => [
            'is_active' => false,
        ]);
    }

    public function socialOnly(): static
    {
        return $this->state(fn (array $attributes) => [
            'password' => null,
        ]);
    }
}
