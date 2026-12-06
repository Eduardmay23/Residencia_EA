-- ==============================================================================
-- PERMITIR SKU REPETIDOS (EJ. "SIN CODIGO" O FECHAS REPETIDAS)
-- Ejecutar en: Supabase > SQL Editor > New query > Run
-- ==============================================================================

-- 1. Quitar la restricción UNIQUE de la columna sku en public.products
ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_sku_key;

-- Por si se creó un índice único con otro nombre
DROP INDEX IF EXISTS public.products_sku_key;

-- 2. Establecer 'SIN CODIGO' como valor por defecto si viene vacío
ALTER TABLE public.products
  ALTER COLUMN sku SET DEFAULT 'SIN CODIGO';

-- 3. Mantener índice normal (no único) para que las búsquedas por SKU sigan rápidas
CREATE INDEX IF NOT EXISTS idx_products_sku ON public.products(sku);
