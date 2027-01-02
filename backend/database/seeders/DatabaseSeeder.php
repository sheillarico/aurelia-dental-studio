<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\Branch;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed FAKE development accounts only — never run in production with real patient data.
     * All accounts use example.test addresses and local-only development passwords.
     */
    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command?->warn('DatabaseSeeder is disabled in production.');

            return;
        }

        $password = 'Password123!';

        $branchA = Branch::firstOrCreate(
            ['name' => 'Aurelia Test Branch — Makati'],
            ['address' => '123 Sample Street, Makati City (Fake Address)', 'is_active' => true],
        );

        $branchB = Branch::firstOrCreate(
            ['name' => 'Aurelia Test Branch — Quezon City'],
            ['address' => '456 Sample Avenue, Quezon City (Fake Address)', 'is_active' => true],
        );

        $owner = User::firstOrCreate(
            ['email' => 'owner@example.test'],
            [
                'name' => 'Sample Owner',
                'password' => $password,
                'email_verified_at' => now(),
                'privacy_accepted_at' => now(),
            ],
        );
        $owner->forceFill(['role' => UserRole::Owner, 'is_active' => true])->save();

        $staff = User::firstOrCreate(
            ['email' => 'staff@example.test'],
            [
                'name' => 'Sample Staff',
                'password' => $password,
                'email_verified_at' => now(),
                'privacy_accepted_at' => now(),
            ],
        );
        $staff->forceFill(['role' => UserRole::Staff, 'branch_id' => $branchA->id, 'is_active' => true])->save();

        $dentist = User::firstOrCreate(
            ['email' => 'dentist@example.test'],
            [
                'name' => 'Sample Dentist',
                'password' => $password,
                'email_verified_at' => now(),
                'privacy_accepted_at' => now(),
            ],
        );
        $dentist->forceFill(['role' => UserRole::Dentist, 'branch_id' => null, 'is_active' => true])->save();
        $dentist->branches()->syncWithoutDetaching([$branchA->id, $branchB->id]);

        $patient = User::firstOrCreate(
            ['email' => 'patient@example.test'],
            [
                'name' => 'Sample Patient',
                'password' => $password,
                'email_verified_at' => now(),
                'privacy_accepted_at' => now(),
            ],
        );
        $patient->forceFill(['role' => UserRole::Patient, 'branch_id' => null, 'is_active' => true])->save();

        $this->command?->info('Seeded fake development accounts (password for all: Password123!):');
        $this->command?->info('  owner@example.test / staff@example.test / dentist@example.test / patient@example.test');
    }
}
