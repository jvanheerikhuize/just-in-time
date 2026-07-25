# Working in just-in-time

Post-apocalyptic RPG in Fallout II style. Zero external dependencies; vanilla JS + Canvas. Content is data-driven (specs.config.yaml + entity files). Game runs in browser, supports modding via declarative data.

## How to Work Here

**Architecture:**
- `specs/` — feature specs and entity definitions (data-driven content)
- `specs.config.yaml` — game configuration (difficulty, content toggles)
- `src/` — game engine (UI, rendering, mechanics)
- Savegames persist in browser localStorage

**Adding content (NPCs, quests, items):**
1. Define entity in `specs/entities/` (YAML or JSON)
2. Reference in quest/dialogue specs
3. Test in-game via browser console: `game.addEntity(spec)`
4. Commit entity + quest changes together

**Before committing:**
- Test that savegames persist across browser refresh
- Verify all dialogue trees have exit nodes
- Run `npm test` (if test suite exists) to validate specs
- Document new content types in `MODDING.md` if creating new entity kind

**Game is playable in browser without build step.** Test after changes.
