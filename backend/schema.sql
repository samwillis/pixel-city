CREATE TABLE IF NOT EXISTS cities (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL, night boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS players (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 city_id uuid NOT NULL REFERENCES cities ON DELETE CASCADE,
 guest text NOT NULL, name text NOT NULL, color text NOT NULL,
 UNIQUE(city_id,guest), UNIQUE(city_id,id)
);
CREATE TABLE IF NOT EXISTS tiles (
 city_id uuid NOT NULL REFERENCES cities ON DELETE CASCADE,
 x int NOT NULL CHECK(x BETWEEN 0 AND 35),
 y int NOT NULL CHECK(y BETWEEN 0 AND 35),
 building text NOT NULL, player_id uuid NOT NULL, edit_id uuid NOT NULL,
 PRIMARY KEY(city_id,x,y),
 FOREIGN KEY (city_id,player_id) REFERENCES players(city_id,id)
);
CREATE TABLE IF NOT EXISTS presence (
 city_id uuid NOT NULL, connection uuid NOT NULL, player_id uuid NOT NULL,
 x double precision NOT NULL, y double precision NOT NULL, seen timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(city_id,connection),
 FOREIGN KEY(city_id,player_id) REFERENCES players(city_id,id) ON DELETE CASCADE
);

-- Fractional grid coordinates allow smooth movement inside a tile.
ALTER TABLE presence ADD COLUMN IF NOT EXISTS move_id uuid;
DO $$
BEGIN
 IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public'
            AND table_name='presence' AND column_name='x' AND data_type='integer') THEN
   ALTER TABLE presence ALTER COLUMN x TYPE double precision,
                        ALTER COLUMN y TYPE double precision;
 END IF;
END $$;
ALTER TABLE presence ADD COLUMN IF NOT EXISTS tool text;

-- Widen existing islands atomically, retaining every placed tile.
ALTER TABLE tiles
  DROP CONSTRAINT IF EXISTS tiles_x_check,
  DROP CONSTRAINT IF EXISTS tiles_y_check,
  ADD CONSTRAINT tiles_x_check CHECK (x BETWEEN 0 AND 35),
  ADD CONSTRAINT tiles_y_check CHECK (y BETWEEN 0 AND 35);
