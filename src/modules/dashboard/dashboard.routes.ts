import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../../db';
import { authenticate, authorize } from '../../middlewares/authMiddleware';

export const dashboardRouter = Router();

// All validated users can access dashboard summaries
dashboardRouter.use(authenticate, authorize(['VIEWER', 'ANALYST', 'ADMIN']));

dashboardRouter.get('/summary', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // We aggregate data directly in the database for efficiency
    const incomeAgg = await prisma.financialRecord.aggregate({
      _sum: { amount: true },
      where: { type: 'INCOME' },
    });

    const expenseAgg = await prisma.financialRecord.aggregate({
      _sum: { amount: true },
      where: { type: 'EXPENSE' },
    });

    const totalIncome = Number(incomeAgg._sum.amount || 0);
    const totalExpenses = Number(expenseAgg._sum.amount || 0);
    const netBalance = totalIncome - totalExpenses;

    // Category-wise totals
    const categoryTotalsData = await prisma.financialRecord.groupBy({
      by: ['category', 'type'],
      _sum: { amount: true },
    });

    // Formatting category totals
    const categoryTotals = categoryTotalsData.map((c) => ({
      category: c.category,
      type: c.type,
      total: Number(c._sum.amount || 0),
    }));

    // Recent activity (Last 5 records)
    const recentActivity = await prisma.financialRecord.findMany({
      orderBy: { date: 'desc' },
      take: 5,
    });

    // Monthly trends for the last 6 months (including current month)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setUTCDate(1);
    sixMonthsAgo.setUTCHours(0, 0, 0, 0);
    sixMonthsAgo.setUTCMonth(sixMonthsAgo.getUTCMonth() - 5);

    const trendRecords = await prisma.financialRecord.findMany({
      where: {
        date: {
          gte: sixMonthsAgo,
        },
      },
      select: {
        amount: true,
        type: true,
        date: true,
      },
      orderBy: {
        date: 'asc',
      },
    });

    const monthlyTrendsMap = new Map<string, { month: string; income: number; expense: number; net: number }>();

    for (const record of trendRecords) {
      const month = record.date.toISOString().slice(0, 7); // YYYY-MM
      if (!monthlyTrendsMap.has(month)) {
        monthlyTrendsMap.set(month, { month, income: 0, expense: 0, net: 0 });
      }

      const bucket = monthlyTrendsMap.get(month)!;
      const amount = Number(record.amount);

      if (record.type === 'INCOME') {
        bucket.income += amount;
      } else {
        bucket.expense += amount;
      }
      bucket.net = bucket.income - bucket.expense;
    }

    const monthlyTrends = Array.from(monthlyTrendsMap.values());

    res.status(200).json({
      status: 'success',
      data: {
        totalIncome,
        totalExpenses,
        netBalance,
        categoryTotals,
        recentActivity,
        monthlyTrends,
      },
    });
  } catch (error) {
    next(error);
  }
});
