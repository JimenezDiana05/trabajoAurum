ALTER TABLE envio
    ADD COLUMN IF NOT EXISTS estado VARCHAR(20);

UPDATE envio
SET estado = CASE
    WHEN fecha_entrega IS NOT NULL THEN 'ENTREGADO'
    WHEN fecha_envio IS NOT NULL THEN 'EN_TRANSITO'
    ELSE 'PROCESANDO'
END
WHERE estado IS NULL
   OR estado NOT IN ('PROCESANDO', 'EN_TRANSITO', 'EN_REPARTO', 'ENTREGADO');

ALTER TABLE envio
    ALTER COLUMN estado SET DEFAULT 'PROCESANDO';

ALTER TABLE envio
    ALTER COLUMN estado SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'ck_envio_estado'
          AND conrelid = 'envio'::regclass
    ) THEN
        ALTER TABLE envio
            ADD CONSTRAINT ck_envio_estado
            CHECK (estado IN ('PROCESANDO', 'EN_TRANSITO', 'EN_REPARTO', 'ENTREGADO'));
    END IF;
END
$$;
