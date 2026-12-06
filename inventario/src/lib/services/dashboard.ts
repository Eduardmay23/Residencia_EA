import { createClient } from '@/lib/supabase/client';

export interface DashboardMetrics {
  totalProducts: number;
  lowStockAlerts: number;
  dailyConsumption: number;
  activeLoans: number;
  totalStock: number;
  totalTools: number;
}

export interface ActivityItem {
  id: string;
  title: string;
  details: string;
  timeAgo: string;
}

export async function getDashboardData(): Promise<{
  metrics: DashboardMetrics;
  recentActivities: ActivityItem[];
}> {
  try {
    const supabase = createClient();

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    // Consultas en paralelo
    const [productsRes, loansRes, dailyMovRes, activitiesRes] = await Promise.all([
      supabase.from('products').select('stock, low_stock_threshold, item_type'),
      supabase.from('loans').select('id').eq('status', 'active'),
      supabase
        .from('movements')
        .select('quantity')
        .eq('type', 'consumption')
        .gte('date', startOfToday.toISOString()),
      supabase.from('activities').select('*').order('created_at', { ascending: false }).limit(5),
    ]);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const allItems: any[] = productsRes.data || [];
    const totalProducts = allItems.filter((p) => (p.item_type || 'product') === 'product').length;
    const totalTools = allItems.filter((p) => p.item_type === 'tool').length;
    const totalStock = allItems.reduce((acc, p) => acc + (p.stock || 0), 0);
    const lowStockAlerts = allItems.filter(
      (p) => (p.stock || 0) < (p.low_stock_threshold || 5)
    ).length;

    const dailyConsumption = (dailyMovRes.data || []).reduce(
      (acc, m) => acc + (m.quantity || 0),
      0
    );

    const activeLoans = (loansRes.data || []).length;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recentActivities: ActivityItem[] = (activitiesRes.data || []).map((act: any) => {
      const created = new Date(act.created_at);
      const diffMs = Date.now() - created.getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMins / 60);

      let timeAgo = `Hace ${diffMins} min`;
      if (diffHours > 0) timeAgo = `Hace ${diffHours} h`;
      if (diffHours > 24) timeAgo = `${Math.floor(diffHours / 24)} días`;

      return {
        id: act.id,
        title:
          act.type === 'loan_created'
            ? 'Nuevo Préstamo'
            : act.type === 'loan_returned'
              ? 'Devolución'
              : act.type === 'product_added'
                ? 'Producto Registrado'
                : 'Movimiento de Inventario',
        details: act.details,
        timeAgo,
      };
    });

    return {
      metrics: {
        totalProducts,
        lowStockAlerts,
        dailyConsumption,
        activeLoans,
        totalStock,
        totalTools,
      },
      recentActivities,
    };
  } catch (err) {
    console.warn('Error cargando métricas de dashboard:', err);
    return {
      metrics: {
        totalProducts: 0,
        lowStockAlerts: 0,
        dailyConsumption: 0,
        activeLoans: 0,
        totalStock: 0,
        totalTools: 0,
      },
      recentActivities: [],
    };
  }
}

