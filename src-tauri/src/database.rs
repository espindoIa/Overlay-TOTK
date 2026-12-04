use rusqlite::{params, Connection, Result};
use serde::{Deserialize, Serialize};
use std::path::Path;

const SCHEMA_SQL: &str = include_str!("../schema.sql");

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SqlitePoiRecord {
    pub id: String,
    pub name_pt: String,
    pub name_en: String,
    pub category: String,
    pub layer: String,
    pub region: String,
    pub x: i32,
    pub y: i32,
    pub z: Option<i32>,
    pub status: String,
    pub chest_looted: bool,
}

pub struct TotkDatabase {
    conn: Connection,
}

impl TotkDatabase {
    /// Opens or creates the local SQLite database and applies the relational schema.
    pub fn open<P: AsRef<Path>>(db_path: P) -> Result<Self> {
        let conn = Connection::open(db_path)?;
        conn.execute_batch(SCHEMA_SQL)?;
        conn.execute(
            "INSERT OR IGNORE INTO profiles (id, name) VALUES ('profile-default', 'Aventura Principal')",
            [],
        )?;
        Ok(Self { conn })
    }

    /// Queries only POIs intersecting the current map viewport bounding box (spatial index backed).
    pub fn query_pois_in_bbox(
        &self,
        profile_id: &str,
        layer: &str,
        min_x: i32,
        max_x: i32,
        min_y: i32,
        max_y: i32,
    ) -> Result<Vec<SqlitePoiRecord>> {
        let mut stmt = self.conn.prepare(
            "SELECT
                p.id, p.name_pt, p.name_en, p.category, p.layer, p.region,
                p.x, p.y, p.z,
                COALESCE(pp.status, 'pending') AS status,
                COALESCE(pp.chest_looted, 0) AS chest_looted
             FROM pois p
             LEFT JOIN poi_progress pp
               ON pp.poi_id = p.id AND pp.profile_id = ?1
             WHERE p.layer = ?2
               AND p.x BETWEEN ?3 AND ?4
               AND p.y BETWEEN ?5 AND ?6
             ORDER BY p.category, p.name_pt",
        )?;

        let rows = stmt.query_map(
            params![profile_id, layer, min_x, max_x, min_y, max_y],
            |row| {
                Ok(SqlitePoiRecord {
                    id: row.get(0)?,
                    name_pt: row.get(1)?,
                    name_en: row.get(2)?,
                    category: row.get(3)?,
                    layer: row.get(4)?,
                    region: row.get(5)?,
                    x: row.get(6)?,
                    y: row.get(7)?,
                    z: row.get(8)?,
                    status: row.get(9)?,
                    chest_looted: row.get::<_, i32>(10)? != 0,
                })
            },
        )?;

        let mut items = Vec::new();
        for item in rows {
            items.push(item?);
        }
        Ok(items)
    }

    /// Updates completion status for a specific POI within a player profile.
    pub fn set_poi_status(
        &self,
        profile_id: &str,
        poi_id: &str,
        status: &str,
        chest_looted: bool,
    ) -> Result<()> {
        self.conn.execute(
            "INSERT INTO poi_progress (profile_id, poi_id, status, chest_looted, completed_at)
             VALUES (?1, ?2, ?3, ?4, CASE WHEN ?3 = 'completed' THEN datetime('now') ELSE NULL END)
             ON CONFLICT(profile_id, poi_id) DO UPDATE SET
               status = excluded.status,
               chest_looted = excluded.chest_looted,
               completed_at = excluded.completed_at",
            params![profile_id, poi_id, status, if chest_looted { 1 } else { 0 }],
        )?;
        Ok(())
    }
}
