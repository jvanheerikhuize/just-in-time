/**
 * Tests for InventorySystem -- first tests in this repo, so scoped to the
 * module with the most numeric/state logic and no prior coverage at all.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { InventorySystem } from '../src/js/systems/InventorySystem.js';
import { ITEM_DEFS } from '../src/js/data/items.js';

function makeGame(carryWeight) {
  const game = {
    player: {
      carryWeight,
      equipped: { weapon: null, armor: null },
    },
  };
  return game;
}

describe('InventorySystem.addItem / removeItem', () => {
  test('stacks a stackable item and reports its count', () => {
    const inv = new InventorySystem(makeGame(50));
    inv.addItem('stimpak', 2);
    inv.addItem('stimpak', 1);
    assert.equal(inv.getItemCount('stimpak'), 3);
    assert.equal(inv.hasItem('stimpak', 3), true);
    assert.equal(inv.hasItem('stimpak', 4), false);
  });

  test('refuses to add an item that would exceed carry weight', () => {
    const inv = new InventorySystem(makeGame(4)); // pipe_rifle weighs 5
    const added = inv.addItem('pipe_rifle');
    assert.equal(added, false);
    assert.equal(inv.getItemCount('pipe_rifle'), 0);
  });

  test('removeItem drops the stack once its count reaches zero', () => {
    const inv = new InventorySystem(makeGame(50));
    inv.addItem('scrap_metal', 2);
    inv.removeItem('scrap_metal', 2);
    assert.equal(inv.hasItem('scrap_metal'), false);
    assert.equal(inv.getItems().length, 0);
  });
});

describe('InventorySystem.equipItem swap', () => {
  test('swapping to a lighter item returns the previous one to inventory', () => {
    const inv = new InventorySystem(makeGame(50));
    inv.game.player.equipped.weapon = { ...ITEM_DEFS.baseball_bat, id: 'baseball_bat' };
    inv.addItem('combat_knife'); // weight 1, well within budget

    const ok = inv.equipItem('combat_knife');

    assert.equal(ok, true);
    assert.equal(inv.game.player.equipped.weapon.id, 'combat_knife');
    assert.equal(inv.hasItem('combat_knife'), false, 'the newly equipped item leaves inventory');
    assert.equal(inv.hasItem('baseball_bat'), true, 'the previously equipped item comes back');
  });

  test(
    'regression: a swap that would overflow carry weight is refused, not silently destroyed',
    () => {
      // carryWeight = 3 is exactly combat_knife's own weight (1) plus enough
      // slack that the *old* buggy order (add the previous item back before
      // removing the new one) would count both items at once and reject the
      // add -- but the new order (remove the new item first) makes the swap
      // legitimately fit. So instead make the previous item strictly too
      // heavy to ever fit alongside anything: metal_armor (15) vs a
      // carryWeight of 3.
      const inv = new InventorySystem(makeGame(3));
      inv.game.player.equipped.armor = { ...ITEM_DEFS.metal_armor, id: 'metal_armor' };
      inv.addItem('vault_suit'); // weight 2, fits under carryWeight 3 on its own

      const ok = inv.equipItem('vault_suit');

      assert.equal(ok, false, 'the swap must be refused, not silently applied');
      assert.equal(
        inv.game.player.equipped.armor.id,
        'metal_armor',
        'the previously equipped item must still be equipped -- not lost'
      );
      assert.equal(
        inv.hasItem('vault_suit'),
        true,
        'the item that failed to equip must still be in inventory'
      );
    }
  );

  test('equipping into an empty slot needs no swap check', () => {
    const inv = new InventorySystem(makeGame(50));
    inv.addItem('pistol_10mm');

    const ok = inv.equipItem('pistol_10mm');

    assert.equal(ok, true);
    assert.equal(inv.game.player.equipped.weapon.id, 'pistol_10mm');
    assert.equal(inv.hasItem('pistol_10mm'), false);
  });

  test('equipping an item not in inventory fails', () => {
    const inv = new InventorySystem(makeGame(50));
    assert.equal(inv.equipItem('pistol_10mm'), false);
  });

  test('equipping a non-equippable item fails without touching equipped slots', () => {
    const inv = new InventorySystem(makeGame(50));
    inv.addItem('stimpak');
    assert.equal(inv.equipItem('stimpak'), false);
    assert.equal(inv.game.player.equipped.weapon, null);
  });
});

describe('InventorySystem.unequipSlot', () => {
  test('moves the equipped item back to inventory and clears the slot', () => {
    const inv = new InventorySystem(makeGame(50));
    inv.game.player.equipped.weapon = { ...ITEM_DEFS.baseball_bat, id: 'baseball_bat' };

    inv.unequipSlot('weapon');

    assert.equal(inv.game.player.equipped.weapon, null);
    assert.equal(inv.hasItem('baseball_bat'), true);
  });

  test(
    'regression: refuses to unequip into a full inventory instead of deleting the item',
    () => {
      const inv = new InventorySystem(makeGame(2));
      inv.game.player.equipped.armor = { ...ITEM_DEFS.metal_armor, id: 'metal_armor' }; // weight 15
      inv.addItem('vault_suit'); // weight 2, already at carry capacity

      inv.unequipSlot('armor');

      assert.notEqual(
        inv.game.player.equipped.armor,
        null,
        'the item must stay equipped when there is no room for it'
      );
      assert.equal(inv.hasItem('metal_armor'), false, 'it must not be duplicated into inventory either');
    }
  );

  test('does nothing when the slot is already empty', () => {
    const inv = new InventorySystem(makeGame(50));
    assert.doesNotThrow(() => inv.unequipSlot('weapon'));
  });
});
