-- ==============================================================================
-- MÓDULO DE HERRAMIENTAS Y ESTADO FÍSICO DE PRODUCTOS/HERRAMIENTAS
-- Ejecutar en: Supabase > SQL Editor > New query > Run
-- ==============================================================================

-- 1. Distinguir entre 'product' (Producto) y 'tool' (Herramienta)
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS item_type TEXT NOT NULL DEFAULT 'product';

ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_item_type_check;

ALTER TABLE public.products
  ADD CONSTRAINT products_item_type_check
  CHECK (item_type IN ('product', 'tool'));

-- 2. Estado físico / condición del producto o herramienta
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS condition TEXT NOT NULL DEFAULT 'bueno';

ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_condition_check;

ALTER TABLE public.products
  ADD CONSTRAINT products_condition_check
  CHECK (condition IN ('nuevo', 'bueno', 'regular', 'mantenimiento', 'danado'));

-- Índice para filtrar rápidamente productos vs herramientas
CREATE INDEX IF NOT EXISTS idx_products_item_type ON public.products(item_type);

-- 3. Pasar automáticamente al apartado de Herramientas todos los artículos
--    que ya estén registrados en la categoría "Herramientas" (sin importar mayúsculas/minúsculas)
UPDATE public.products
SET item_type = 'tool'
WHERE LOWER(TRIM(COALESCE(category_name, ''))) LIKE '%herramienta%';

