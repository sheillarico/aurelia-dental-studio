<?php

namespace Tests\Feature\Auth;

use App\Enums\UserRole;
use App\Models\AuditLog;
use App\Models\Branch;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class RbacAndBranchAccessTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Route::middleware(['api', 'auth:sanctum', 'active', 'role:owner'])->get('/api/_test/owner-only', fn () => response()->json(['ok' => true]));
        Route::middleware(['api', 'auth:sanctum', 'active', 'role:staff,owner'])->get('/api/_test/staff-or-owner', fn () => response()->json(['ok' => true]));
    }

    public function test_role_middleware_enforces_authentication_and_exact_role_lists(): void
    {
        $this->stateful()->getJson('/api/_test/owner-only')->assertStatus(401)->assertJsonPath('code', 'unauthenticated');

        $owner = User::factory()->owner()->create();
        $staff = User::factory()->staff()->create();
        $dentist = User::factory()->dentist()->create();
        $patient = User::factory()->patient()->create();

        $this->actingAs($patient, 'web')->stateful()->getJson('/api/_test/owner-only')
            ->assertStatus(403)->assertJsonPath('code', 'forbidden');
        $this->actingAs($staff, 'web')->stateful()->getJson('/api/_test/owner-only')
            ->assertStatus(403)->assertJsonPath('code', 'forbidden');
        $this->actingAs($dentist, 'web')->stateful()->getJson('/api/_test/owner-only')
            ->assertStatus(403)->assertJsonPath('code', 'forbidden');
        $this->actingAs($owner, 'web')->stateful()->getJson('/api/_test/owner-only')
            ->assertOk()->assertJsonPath('ok', true);

        $this->actingAs($staff, 'web')->stateful()->getJson('/api/_test/staff-or-owner')->assertOk();
        $this->actingAs($owner, 'web')->stateful()->getJson('/api/_test/staff-or-owner')->assertOk();
        $this->actingAs($patient, 'web')->stateful()->getJson('/api/_test/staff-or-owner')->assertStatus(403);
    }

    public function test_can_access_branch_scoping_by_role_and_active_status(): void
    {
        $branchA = Branch::factory()->create();
        $branchB = Branch::factory()->create();

        $owner = User::factory()->owner()->create();
        $this->assertTrue($owner->canAccessBranch($branchA->id));
        $this->assertTrue($owner->canAccessBranch($branchB->id));

        $staff = User::factory()->staff($branchA)->create();
        $this->assertTrue($staff->canAccessBranch($branchA->id));
        $this->assertFalse($staff->canAccessBranch($branchB->id));

        $dentist = User::factory()->dentist()->create();
        $dentist->branches()->attach($branchA->id);
        $this->assertTrue($dentist->canAccessBranch($branchA->id));
        $this->assertFalse($dentist->canAccessBranch($branchB->id));
        $this->assertTrue($dentist->load('branches')->canAccessBranch($branchA->id));

        // Patient never accesses branch staff/dentist data even if branch_id column had a value.
        $patient = User::factory()->patient()->create(['branch_id' => $branchA->id]);
        $this->assertFalse($patient->canAccessBranch($branchA->id));

        // Inactive accounts never pass branch checks.
        $inactiveOwner = User::factory()->owner()->inactive()->create();
        $this->assertFalse($inactiveOwner->canAccessBranch($branchA->id));
        $staff->is_active = false;
        $this->assertFalse($staff->canAccessBranch($branchA->id));
    }

    public function test_user_policy_abilities(): void
    {
        $owner = User::factory()->owner()->create();
        $otherOwner = User::factory()->owner()->create();
        $patient = User::factory()->patient()->create();
        $patientB = User::factory()->patient()->create();
        $branch = Branch::factory()->create();
        $staff = User::factory()->staff($branch)->create();

        $this->assertFalse($patient->can('viewOwn', $patientB));
        $this->assertTrue($patient->can('viewOwn', $patient));
        $this->assertTrue($owner->can('viewOwn', $patient));
        $this->assertFalse($patient->can('viewOwn', $owner));

        $this->assertTrue($patient->can('updateOwnLoginProfile', $patient));
        $this->assertFalse($owner->can('updateOwnLoginProfile', $patient));
        $this->assertTrue($staff->can('updateOwnLoginProfile', $staff));

        $this->assertTrue($owner->can('manageStaff', User::class));
        $this->assertTrue($otherOwner->can('manageStaff', User::class));
        $this->assertFalse($staff->can('manageStaff', User::class));
        $this->assertFalse($patient->can('manageStaff', User::class));
        $this->assertTrue($owner->can('accessBranch', [User::class, $branch->id]));
        $this->assertTrue($staff->can('accessBranch', [User::class, $branch->id]));
        $this->assertFalse($patient->can('accessBranch', [User::class, $branch->id]));
    }

    public function test_privileged_fields_are_not_mass_assignable_and_password_is_hashed_once(): void
    {
        $user = new User;
        $user->fill([
            'name' => 'Mass Test',
            'email' => 'mass@example.test',
            'password' => 'PlainPassword123',
            'role' => 'owner',
            'branch_id' => 999,
            'is_active' => false,
            'email_verified_at' => now(),
        ]);
        $user->save();

        $fresh = $user->fresh();
        $this->assertSame(UserRole::Patient, $fresh->role);
        $this->assertNull($fresh->branch_id);
        $this->assertTrue($fresh->is_active);
        $this->assertNull($fresh->email_verified_at);
        $this->assertTrue(Hash::check('PlainPassword123', $fresh->password));

        // Hidden attributes are never serialized by default Eloquent toArray.
        $this->assertArrayNotHasKey('password', $fresh->toArray());
        $this->assertArrayNotHasKey('remember_token', $fresh->toArray());
    }

    public function test_audit_logs_are_append_only_and_free_of_sensitive_context(): void
    {
        $logger = app(AuditLogger::class);
        $user = User::factory()->patient()->create();

        $logger->record('test.event', $user->id, null, ['role' => 'patient']);
        $log = AuditLog::where('event', 'test.event')->sole();

        $this->assertSame(['role' => 'patient'], $log->context);
        $this->assertFalse($log->update(['event' => 'tampered.event']));
        $this->assertFalse($log->delete());
        $this->assertDatabaseHas('audit_logs', ['id' => $log->id, 'event' => 'test.event']);
    }

    public function test_create_owner_command_never_accepts_password_flag_and_validates_input(): void
    {
        $command = Artisan::all()['aurelia:create-owner'];
        $this->assertFalse($command->getDefinition()->hasOption('password'));

        // Duplicate email rejected
        User::factory()->patient()->create(['email' => 'taken@example.test']);
        $this->artisan('aurelia:create-owner', ['--name' => 'Dup Owner', '--email' => 'taken@example.test'])
            ->expectsOutputToContain('already exists')
            ->assertFailed();

        // Weak password rejected
        $this->artisan('aurelia:create-owner', ['--name' => 'Weak Owner', '--email' => 'weak@example.test'])
            ->expectsQuestion('Password (hidden)', 'short')
            ->expectsQuestion('Confirm password (hidden)', 'short')
            ->assertFailed();
        $this->assertDatabaseMissing('users', ['email' => 'weak@example.test']);

        // Valid interactive creation creates verified owner that can log in immediately.
        $this->artisan('aurelia:create-owner', ['--name' => 'Clinic Boss', '--email' => 'Boss@Clinic.test'])
            ->expectsQuestion('Password (hidden)', 'StrongOwnerPass1')
            ->expectsQuestion('Confirm password (hidden)', 'StrongOwnerPass1')
            ->expectsOutputToContain('Owner account created')
            ->assertSuccessful();

        $owner = User::where('email', 'boss@clinic.test')->sole();
        $this->assertSame(UserRole::Owner, $owner->role);
        $this->assertTrue($owner->is_active);
        $this->assertNotNull($owner->email_verified_at);

        $this->stateful()->postJson('/api/auth/login', [
            'email' => 'boss@clinic.test',
            'password' => 'StrongOwnerPass1',
        ])->assertOk()->assertJsonPath('redirect_to', '/owner');
    }

    public function test_user_role_enum_home_paths_and_labels(): void
    {
        $this->assertSame('/my/appointments', UserRole::Patient->homePath());
        $this->assertSame('/dentist/schedule', UserRole::Dentist->homePath());
        $this->assertSame('/staff', UserRole::Staff->homePath());
        $this->assertSame('/owner', UserRole::Owner->homePath());
        $this->assertSame('Dentist', UserRole::Dentist->label());
    }
}
