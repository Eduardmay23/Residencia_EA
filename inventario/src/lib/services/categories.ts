import { createClient } from '@/lib/supabase/client';
import { logActivity } from '@/lib/services/activity';
import { Category } from '@/types';

const LOWERCASE_WORDS = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'o', 'en', 'para', 'con', 'sin', 'por', 'a']);

const SPANISH_ACCENT_MAP: Record<string, string> = {
  // Tecnología y electrónica
  electronica: 'electrónica',
  electronicos: 'electrónicos',
  tecnologia: 'tecnología',
  informatica: 'informática',
  computo: 'cómputo',
  telefonos: 'teléfonos',
  telefono: 'teléfono',
  telefonia: 'telefonía',
  camaras: 'cámaras',
  camara: 'cámara',
  baterias: 'baterías',
  bateria: 'batería',
  electricas: 'eléctricas',
  electricos: 'eléctricos',
  electrica: 'eléctrica',
  electrico: 'eléctrico',
  iluminacion: 'iluminación',
  lamparas: 'lámparas',
  lampara: 'lámpara',
  audiovisual: 'audiovisual',
  // Oficina y papelería
  papeleria: 'papelería',
  articulos: 'artículos',
  articulo: 'artículo',
  lapices: 'lápices',
  boligrafos: 'bolígrafos',
  libretas: 'libretas',
  impresion: 'impresión',
  toner: 'tóner',
  // Almacén, ferretería y mantenimiento
  ferreteria: 'ferretería',
  plomeria: 'plomería',
  carpinteria: 'carpintería',
  jardineria: 'jardinería',
  cerrajeria: 'cerrajería',
  albañileria: 'albañilería',
  albanileria: 'albañilería',
  construccion: 'construcción',
  tuberia: 'tubería',
  tuberias: 'tuberías',
  mecanica: 'mecánica',
  mecanicas: 'mecánicas',
  hidraulica: 'hidráulica',
  neumatica: 'neumática',
  medicion: 'medición',
  proteccion: 'protección',
  senalizacion: 'señalización',
  almacen: 'almacén',
  logistica: 'logística',
  vehiculos: 'vehículos',
  vehiculo: 'vehículo',
  plastico: 'plástico',
  plasticos: 'plásticos',
  quimicos: 'químicos',
  quimico: 'químico',
  // Salud, cocina y otros
  medicos: 'médicos',
  medico: 'médico',
  medicina: 'medicina',
  botiquin: 'botiquín',
  higienicos: 'higiénicos',
  higiene: 'higiene',
  cafeteria: 'cafetería',
  cocina: 'cocina',
  utensilios: 'utensilios',
  decoracion: 'decoración',
  musica: 'música',
  graficos: 'gráficos',
  ninos: 'niños',
  ninas: 'niñas',
};

/**
 * Normaliza un texto quitando acentos, espacios extra y convirtiendo a minúsculas
 * para detectar duplicados o palabras reservadas.
 */
export function normalizeCategoryKey(name: string): string {
  return name
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/**
 * Verifica si el nombre corresponde a la categoría reservada "Herramienta(s)".
 */
export function isReservedToolsCategory(name: string): boolean {
  const key = normalizeCategoryKey(name);
  return key === 'herramienta' || key === 'herramientas';
}

/**
 * Aplica ortografía ideal (acentos comunes en español y capitalización limpia).
 * Ej: "  papeleria y  electronica " -> "Papelería y Electrónica"
 */
export function formatCategoryName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';

  return cleaned
    .split(' ')
    .map((word, index) => {
      const noAccentsLower = word
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

      // Respetar diccionario de acentos en español; si no está, conservar lo escrito en minúsculas
      const base = SPANISH_ACCENT_MAP[noAccentsLower] ?? word.toLowerCase();

      if (index > 0 && LOWERCASE_WORDS.has(noAccentsLower)) {
        return base;
      }
      return base.charAt(0).toUpperCase() + base.slice(1);
    })
    .join(' ');
}

export async function getCategories(): Promise<Category[]> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      console.error('Error fetching categories from Supabase:', error);
      return [];
    }
    return data || [];
  } catch (err) {
    console.warn('Supabase no está configurado o no se pudo conectar:', err);
    return [];
  }
}

export async function createCategory(
  rawName: string,
  description?: string
): Promise<{ category: Category; alreadyExisted: boolean }> {
  const formatted = formatCategoryName(rawName);
  if (!formatted) {
    throw new Error('Escribe un nombre válido para la categoría.');
  }

  const supabase = createClient();

  // Comprobar duplicados sin importar mayúsculas, minúsculas o acentos
  const existingList = await getCategories();
  const targetKey = normalizeCategoryKey(formatted);
  const existing = existingList.find((c) => normalizeCategoryKey(c.name) === targetKey);

  if (existing) {
    return { category: existing, alreadyExisted: true };
  }

  const { data, error } = await supabase
    .from('categories')
    .insert([{ name: formatted, description }])
    .select()
    .single();

  if (error) {
    console.error('Error creating category:', error);
    throw error;
  }

  await logActivity('product_added', `Creó la categoría "${formatted}"`);
  return { category: data as Category, alreadyExisted: false };
}

export async function deleteCategory(categoryName: string): Promise<boolean> {
  const supabase = createClient();

  // Verificar si existen productos con stock (> 0) en esta categoría
  const { data: productsInCat, error: checkError } = await supabase
    .from('products')
    .select('id, stock, category_name')
    .gt('stock', 0);

  if (checkError) {
    console.error('Error checking products in category:', checkError);
    throw checkError;
  }

  const targetKey = normalizeCategoryKey(categoryName);
  const activeCount = (productsInCat || []).filter(
    (p) => p.category_name && normalizeCategoryKey(p.category_name) === targetKey
  ).length;

  if (activeCount > 0) {
    throw new Error(
      `No se puede eliminar la categoría "${categoryName}" porque hay ${activeCount} producto(s) en existencia dentro de ella.`
    );
  }

  const { data: deleted, error } = await supabase
    .from('categories')
    .delete()
    .eq('name', categoryName)
    .select('id');

  if (error) {
    console.error('Error deleting category:', error);
    throw error;
  }

  if (!deleted || deleted.length === 0) {
    throw new Error('No tienes permiso para eliminar esta categoría o ya no existe en la tabla de categorías.');
  }

  await logActivity('stock_adjusted', `Eliminó la categoría "${categoryName}"`);
  return true;
}
