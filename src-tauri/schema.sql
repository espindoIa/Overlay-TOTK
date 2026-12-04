-- ============================================================================
-- Purah Pad — Tears of the Kingdom Interactive Overlay
-- SQLite Relational Schema (Windows 11 Local Persistence & Spatial POI Engine)
-- ============================================================================

PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- 1. Perfis de aventura do jogador (suporta múltiplos saves e backup JSON)
CREATE TABLE IF NOT EXISTS profiles (
    id                  TEXT PRIMARY KEY,
    name                TEXT NOT NULL,
    hearts              INTEGER NOT NULL DEFAULT 6 CHECK (hearts BETWEEN 3 AND 40),
    stamina_wheels      REAL NOT NULL DEFAULT 1.4 CHECK (stamina_wheels BETWEEN 1.0 AND 3.0),
    battery_cells       INTEGER NOT NULL DEFAULT 1 CHECK (battery_cells BETWEEN 1 AND 16),
    rupees              INTEGER NOT NULL DEFAULT 0 CHECK (rupees >= 0),
    korok_count         INTEGER NOT NULL DEFAULT 0 CHECK (korok_count BETWEEN 0 AND 1000),
    bubbul_gems_count   INTEGER NOT NULL DEFAULT 0 CHECK (bubbul_gems_count BETWEEN 0 AND 147),
    current_layer       TEXT NOT NULL DEFAULT 'surface' CHECK (current_layer IN ('sky', 'surface', 'depths')),
    current_region      TEXT NOT NULL DEFAULT 'Central Hyrule',
    player_x            INTEGER NOT NULL DEFAULT -254,
    player_y            INTEGER NOT NULL DEFAULT -131,
    player_z            INTEGER NOT NULL DEFAULT 25,
    session_minutes     INTEGER NOT NULL DEFAULT 30,
    updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. Pontos de Interesse (POIs) cartográficos das 3 camadas de Hyrule
CREATE TABLE IF NOT EXISTS pois (
    id                  TEXT PRIMARY KEY,
    name_pt             TEXT NOT NULL,
    name_en             TEXT NOT NULL,
    category            TEXT NOT NULL,
    subcategory         TEXT,
    layer               TEXT NOT NULL CHECK (layer IN ('sky', 'surface', 'depths')),
    region              TEXT NOT NULL,
    x                   INTEGER NOT NULL CHECK (x BETWEEN -5000 AND 5000),
    y                   INTEGER NOT NULL CHECK (y BETWEEN -4000 AND 4000),
    z                   INTEGER,
    spoiler_level       INTEGER NOT NULL DEFAULT 1 CHECK (spoiler_level IN (1, 2, 3)),
    spoiler_topic       TEXT,
    mirror_poi_id       TEXT REFERENCES pois(id) ON DELETE SET NULL,
    hint_subtle         TEXT NOT NULL,
    hint_direct         TEXT NOT NULL,
    solution_full       TEXT NOT NULL,
    rewards_json        TEXT NOT NULL DEFAULT '[]',
    requirements_json   TEXT NOT NULL DEFAULT '[]',
    metadata_json       TEXT NOT NULL DEFAULT '{}'
);

-- Índice composto espacial para consultas rápidas de viewport (frustum culling / bbox)
CREATE INDEX IF NOT EXISTS idx_pois_layer_spatial
    ON pois (layer, x, y);

CREATE INDEX IF NOT EXISTS idx_pois_category_region
    ON pois (category, region);

CREATE INDEX IF NOT EXISTS idx_pois_mirror
    ON pois (mirror_poi_id)
    WHERE mirror_poi_id IS NOT NULL;

-- 3. Status granular de conclusão por perfil (suporta estado completo de Santuários)
CREATE TABLE IF NOT EXISTS poi_progress (
    profile_id          TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    poi_id              TEXT NOT NULL REFERENCES pois(id) ON DELETE CASCADE,
    status              TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'discovered', 'activated', 'completed')),
    chest_looted        INTEGER NOT NULL DEFAULT 0 CHECK (chest_looted IN (0, 1)),
    user_note           TEXT,
    completed_at        TEXT,
    PRIMARY KEY (profile_id, poi_id)
);

CREATE INDEX IF NOT EXISTS idx_poi_progress_profile_status
    ON poi_progress (profile_id, status);

-- 4. Progresso de armaduras e nível de aprimoramento nas Grandes Fadas (0★–4★)
CREATE TABLE IF NOT EXISTS armor_progress (
    profile_id          TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    armor_id            TEXT NOT NULL,
    owned               INTEGER NOT NULL DEFAULT 0 CHECK (owned IN (0, 1)),
    upgrade_level       INTEGER NOT NULL DEFAULT 0 CHECK (upgrade_level BETWEEN 0 AND 4),
    is_target_goal      INTEGER NOT NULL DEFAULT 0 CHECK (is_target_goal IN (0, 1)),
    PRIMARY KEY (profile_id, armor_id)
);

-- 5. Inventário de materiais e dispositivos Zonai do jogador
CREATE TABLE IF NOT EXISTS inventory (
    profile_id          TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    item_key            TEXT NOT NULL,
    item_type           TEXT NOT NULL CHECK (item_type IN ('material', 'ingredient', 'zonai_device')),
    quantity            INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    PRIMARY KEY (profile_id, item_key, item_type)
);

-- 6. Rotas planejadas e waypoints sequenciais
CREATE TABLE IF NOT EXISTS routes (
    id                  TEXT PRIMARY KEY,
    profile_id          TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    name                TEXT NOT NULL,
    is_active           INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at          TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS route_waypoints (
    id                  TEXT PRIMARY KEY,
    route_id            TEXT NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
    poi_id              TEXT REFERENCES pois(id) ON DELETE SET NULL,
    sort_order          INTEGER NOT NULL,
    label               TEXT NOT NULL,
    layer               TEXT NOT NULL CHECK (layer IN ('sky', 'surface', 'depths')),
    x                   INTEGER NOT NULL,
    y                   INTEGER NOT NULL,
    z                   INTEGER
);

CREATE INDEX IF NOT EXISTS idx_route_waypoints_order
    ON route_waypoints (route_id, sort_order);

-- 7. Predefinições de filtro personalizadas e estado do overlay
CREATE TABLE IF NOT EXISTS overlay_preferences (
    key                 TEXT PRIMARY KEY,
    value_json          TEXT NOT NULL,
    updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);
