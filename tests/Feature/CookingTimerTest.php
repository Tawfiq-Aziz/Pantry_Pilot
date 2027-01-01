<?php

namespace Tests\Feature;

use App\Models\CookingTimerPreset;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CookingTimerTest extends TestCase
{
    use RefreshDatabase;

    public function test_cooking_timer_requires_authentication(): void
    {
        $this->get('/cooking-timer')->assertRedirect('/login');
    }

    public function test_authenticated_user_can_open_cooking_timer(): void
    {
        $this->withoutVite()->actingAs(User::factory()->create());

        $this->get('/cooking-timer')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('CookingTimer/Index')
            ->has('presets', 0));
    }

    public function test_user_can_save_and_delete_a_timer_preset(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $this->post('/cooking-timer/presets', [
            'name' => 'Roasted carrots',
            'duration_seconds' => 900,
        ])->assertRedirect();

        $preset = CookingTimerPreset::where('user_id', $user->id)->firstOrFail();
        $this->assertSame('Roasted carrots', $preset->name);
        $this->assertSame(900, $preset->duration_seconds);

        $this->delete('/cooking-timer/presets/'.$preset->id)->assertRedirect();
        $this->assertDatabaseMissing('cooking_timer_presets', ['id' => $preset->id]);
    }

    public function test_timer_presets_validate_name_and_duration(): void
    {
        $this->actingAs(User::factory()->create())
            ->post('/cooking-timer/presets', [
                'name' => '',
                'duration_seconds' => 0,
            ])
            ->assertSessionHasErrors(['name', 'duration_seconds']);
    }

    public function test_user_cannot_view_or_delete_another_users_preset(): void
    {
        $preset = CookingTimerPreset::create([
            'user_id' => User::factory()->create()->id,
            'name' => 'Pasta',
            'duration_seconds' => 600,
        ]);

        $this->actingAs(User::factory()->create());

        $this->withoutVite()->get('/cooking-timer')->assertInertia(fn (Assert $page) => $page
            ->has('presets', 0));
        $this->delete('/cooking-timer/presets/'.$preset->id)->assertNotFound();
        $this->assertDatabaseHas('cooking_timer_presets', ['id' => $preset->id]);
    }
}