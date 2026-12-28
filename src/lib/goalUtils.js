// Check if a date is the first Friday of its month
export function isFirstFridayOfMonth(dateStr) {
  const date = new Date(dateStr + 'T12:00:00');
  if (date.getDay() !== 5) return false; // Not Friday
  return date.getDate() <= 7; // First 7 days = first week
}

// Get number of days in a month
export function getDaysInMonth(month, year) {
  return new Date(year, month, 0).getDate();
}

// Calculate daily meta from monthly goal
export function getDailyGoal(monthlyGoal, daysInMonth) {
  if (!monthlyGoal || !daysInMonth) return 0;
  return monthlyGoal / daysInMonth;
}

// Calculate accumulated balance
// For additives: recalculate daily goal by discounting donation days from the monthly goal
export function calculateAccumulated(dailySales, goals, daysInMonth) {
  // Count donation/skip days to adjust additives goal
  const skipDays = dailySales.filter(s => s.additives_donation || s.additives_auto_skip);
  const dailyAdditivesGoal = getDailyGoal(goals.additives_goal, daysInMonth);
  // Subtract the daily goal for each donation day from the monthly additives goal
  const adjustedAdditivesGoal = (goals.additives_goal || 0) - skipDays.reduce((acc) => acc + dailyAdditivesGoal, 0);
  const activeDays = daysInMonth - skipDays.length;
  const adjustedDailyAdditivesGoal = activeDays > 0 ? adjustedAdditivesGoal / activeDays : dailyAdditivesGoal;

  const dailyGoals = {
    fuel: getDailyGoal(goals.fuel_goal, daysInMonth),
    additives: adjustedDailyAdditivesGoal,
    arla: getDailyGoal(goals.arla_goal, daysInMonth),
    aggregates: getDailyGoal(goals.aggregates_goal, daysInMonth),
    gross_profit: getDailyGoal(goals.gross_profit_goal, daysInMonth),
  };

  let accumulated = { fuel: 0, additives: 0, arla: 0, aggregates: 0, gross_profit: 0 };
  
  return dailySales.map(sale => {
    const skipAdditives = sale.additives_donation || sale.additives_auto_skip;
    
    const dayBalance = {
      fuel: (sale.fuel_sale || 0) - dailyGoals.fuel,
      additives: skipAdditives ? 0 : (sale.additives_sale || 0) - dailyGoals.additives,
      arla: (sale.arla_sale || 0) - dailyGoals.arla,
      aggregates: (sale.aggregates_sale || 0) - dailyGoals.aggregates,
      gross_profit: (sale.gross_profit || 0) - dailyGoals.gross_profit,
    };

    accumulated = {
      fuel: accumulated.fuel + dayBalance.fuel,
      additives: accumulated.additives + dayBalance.additives,
      arla: accumulated.arla + dayBalance.arla,
      aggregates: accumulated.aggregates + dayBalance.aggregates,
      gross_profit: accumulated.gross_profit + dayBalance.gross_profit,
    };

    return {
      ...sale,
      dailyGoals,
      dayBalance,
      accumulated: { ...accumulated },
      skipAdditives,
    };
  });
}

// Format number for display
export function formatNumber(num, decimals = 2) {
  if (num === null || num === undefined || isNaN(num)) return '—';
  return num.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

// Format value by category type
export function formatCellValue(value, catKey) {
  if (value === null || value === undefined || isNaN(value)) return '—';
  if (catKey === 'fuel' || catKey === 'arla') {
    return formatNumber(value, 3) + 'L';
  }
  if (catKey === 'aggregates' || catKey === 'gross_profit') {
    return 'R$' + formatNumber(value, 2);
  }
  // additives: integer units
  return formatNumber(value, value % 1 === 0 ? 0 : 1);
}

// Get month name in Portuguese
export function getMonthName(month) {
  const names = ['', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  return names[month] || '';
}

// Calculate monthly summary
export function calculateMonthlySummary(processedSales, goals) {
  const totalSales = processedSales.reduce((acc, s) => ({
    fuel: acc.fuel + (s.fuel_sale || 0),
    additives: acc.additives + (s.skipAdditives ? 0 : (s.additives_sale || 0)),
    arla: acc.arla + (s.arla_sale || 0),
    aggregates: acc.aggregates + (s.aggregates_sale || 0),
    gross_profit: acc.gross_profit + (s.gross_profit || 0),
  }), { fuel: 0, additives: 0, arla: 0, aggregates: 0, gross_profit: 0 });

  const daysWithData = processedSales.filter(s => s.fuel_sale > 0).length;
  const skipDays = processedSales.filter(s => s.skipAdditives).length;
  const daysInMonth = getDaysInMonth(goals.month, goals.year);

  const categories = [
    { key: 'fuel', label: 'Combustível', goal: goals.fuel_goal || 0, sold: totalSales.fuel },
    { key: 'additives', label: 'Aditivos', goal: goals.additives_goal || 0, sold: totalSales.additives },
    { key: 'arla', label: 'ARLA', goal: goals.arla_goal || 0, sold: totalSales.arla },
    { key: 'aggregates', label: 'Agregados', goal: goals.aggregates_goal || 0, sold: totalSales.aggregates },
    { key: 'gross_profit', label: 'Lucro Bruto', goal: goals.gross_profit_goal || 0, sold: totalSales.gross_profit },
  ];

  return categories.map(cat => {
    // Para aditivos: a projeção desconta os dias de 1ª Sexta/Doação (skipAdditives)
    const projectionDays = cat.key === 'additives' && skipDays > 0
      ? Math.max(1, daysInMonth - skipDays)
      : daysInMonth;
    return {
      ...cat,
      projection: daysWithData > 0 ? (cat.sold / daysWithData) * projectionDays : 0,
      percentage: cat.goal > 0 ? (cat.sold / cat.goal) * 100 : 0,
      balance: cat.sold - cat.goal,
    };
  });
}