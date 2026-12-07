-- Evidencia opcional en movimientos de consumo interno
-- (La tabla loans ya cuenta con la columna return_image_data)
ALTER TABLE public.movements
ADD COLUMN IF NOT EXISTS evidence_image_data TEXT;
