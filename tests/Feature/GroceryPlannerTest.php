<?php

namespace Tests\Feature;

use App\Models\GroceryItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class GroceryPlannerTest extends TestCase
{
    use RefreshDatabase;

    public function test_grocery_apis_require_authentication_and_ignore_other_user_ids(): void
    {
        $owner = User::factory()->create();
        GroceryItem::create(['user_id' => $owner->id, 'name' => 'Milk', 'expected_price' => 2]);
        $other = User::factory()->create();
        foreach (['/api/checklist', '/api/budget'] as $path) {
            $this->getJson($path.'?user_id='.$owner->id)->assertUnauthorized();
        }
        $this->actingAs($other);
        foreach (['/api/checklist', '/api/budget'] as $path) {
            $this->getJson($path.'?user_id='.$owner->id)->assertOk()->assertJsonCount(0, 'items');
        }
    }

    public function test_checklist_and_budget_share_one_trip(): void
    {
        $this->withoutVite()->actingAs(User::factory()->create());
        $this->get('/budget')->assertRedirect('/checklist');
        $this->put('/budget', ['available_budget' => 5])->assertRedirect('/checklist');
        $this->post('/checklist', [
            'name' => 'Milk', 'category' => 'Dairy', 'quantity' => 2, 'expected_price' => 3.25,
        ])->assertRedirect('/checklist');
        $id = GroceryItem::sole()->id;
        $this->post('/checklist', ['name' => 'Bread', 'category' => 'Bakery']);
        $this->patch("/checklist/{$id}/toggle")->assertRedirect('/checklist');

        $this->get('/checklist?category=Dairy')->assertInertia(fn (Assert $page) => $page
            ->component('Checklist/Index')->has('items', 2)->where('available_budget', 5)
            ->where('items.1.is_completed', true)->where('items.1.estimated_cost', 6.5));
        $this->getJson('/api/budget')->assertJsonPath('remaining_budget', -1.5);
        $this->put("/checklist/{$id}", ['quantity' => 1])->assertRedirect('/checklist');
        $this->getJson('/api/budget')->assertJsonPath('remaining_budget', 1.75);
        $this->put("/checklist/{$id}", ['expected_price' => null]);
        $this->getJson('/api/budget')->assertJsonCount(0, 'items');
        $this->assertDatabaseCount('grocery_items', 2);
    }

    public function test_migration_matches_each_checklist_item_once(): void
    {
        $migration = require database_path('migrations/2026_12_16_140000_merge_grocery_lists.php');
        $migration->down();
        $item = ['user_id' => User::factory()->create()->id, 'name' => 'Rice', 'category' => 'Other', 'quantity' => 2];
        DB::table('grocery_items')->insert($item + ['unit' => 'kg', 'is_completed' => true]);
        DB::table('budget_items')->insert([$item + ['expected_price' => 3], $item + ['expected_price' => 4]]);
        $migration->up();

        $this->assertDatabaseCount('grocery_items', 2);
        $this->assertDatabaseHas('grocery_items', ['unit' => 'kg', 'is_completed' => true, 'expected_price' => 3]);
        $this->assertDatabaseHas('grocery_items', ['expected_price' => 4]);
    }
}
