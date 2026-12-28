import { useState, useMemo, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Download, FileImage, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { getDaysInMonth, calculateAccumulated, isFirstFridayOfMonth, getMonthName } from '@/lib/goalUtils';
import { format } from 'date-fns';
import MonthSelector from '@/components/shared/MonthSelector';
import DailySalesTable from '@/components/sales/DailySalesTable';
import AddSaleDialog from '@/components/sales/AddSaleDialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useStation } from '@/lib/StationContext';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export default function DailySales() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const { activeStation } = useStation();

  const queryClient = useQueryClient();

  const { data: goals = [] } = useQuery({
    queryKey: ['goals', activeStation?.id, month, year],
    queryFn: () => base44.entities.MonthlyGoal.filter({ month, year, station_id: activeStation?.id })
  });

  const { data: sales = [], isLoading } = useQuery({
    queryKey: ['sales', activeStation?.id, month, year],
    queryFn: () => base44.entities.DailySale.filter({ month, year, station_id: activeStation?.id }, 'date')
  });

  const goal = goals[0] || { month, year, fuel_goal: 0, additives_goal: 0, arla_goal: 0, aggregates_goal: 0, gross_profit_goal: 0 };
  const daysInMonth = getDaysInMonth(month, year);

  // Build full month day list with data
  const allDays = useMemo(() => {
    const days = [];
    const salesMap = {};
    sales.forEach((s) => {salesMap[s.date] = s;});

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const existing = salesMap[dateStr];
      const autoSkip = isFirstFridayOfMonth(dateStr);
      days.push({
        date: dateStr,
        month, year,
        fuel_sale: existing?.fuel_sale || 0,
        additives_sale: existing?.additives_sale || 0,
        arla_sale: existing?.arla_sale || 0,
        aggregates_sale: existing?.aggregates_sale || 0,
        gross_profit: existing?.gross_profit || 0,
        additives_donation: existing?.additives_donation || false,
        additives_auto_skip: autoSkip,
        id: existing?.id
      });
    }
    return days;
  }, [sales, month, year, daysInMonth]);

  const processedSales = useMemo(() => calculateAccumulated(allDays, goal, daysInMonth), [allDays, goal, daysInMonth]);

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.DailySale.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sales', activeStation?.id, month, year] })
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.DailySale.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sales', activeStation?.id, month, year] })
  });

  const handleAddClick = () => {
    // Default to today's date or first empty day
    const today = format(new Date(), 'yyyy-MM-dd');
    const todayInMonth = allDays.find((d) => d.date === today);
    setSelectedDate(todayInMonth || allDays.find((d) => !d.id) || allDays[0]);
    setDialogOpen(true);
  };

  const handleRowClick = (sale) => {
    setSelectedDate(sale);
    setDialogOpen(true);
  };

  const handleSave = (formData) => {
    const saleData = {
      ...formData,
      date: selectedDate.date,
      month,
      year,
      station_id: activeStation?.id,
      additives_auto_skip: isFirstFridayOfMonth(selectedDate.date)
    };

    if (selectedDate.id) {
      updateMutation.mutate({ id: selectedDate.id, data: saleData });
    } else {
      createMutation.mutate(saleData);
    }
  };

  const tableRef = useRef(null);

  const captureTable = async () => {
    const el = tableRef.current;
    if (!el) return null;

    const padding = 40;

    // Temporarily make the element fully visible (no overflow clipping)
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'visible';

    // Scroll to top so sticky columns render correctly
    window.scrollTo(0, 0);

    // Force the element to expand to its full scrollable width
    const prevWidth = el.style.width;
    const prevOverflowEl = el.style.overflow;
    el.style.width = el.scrollWidth + 'px';
    el.style.overflow = 'visible';

    // Also expand inner overflow-x-auto container
    const scrollContainer = el.querySelector('.overflow-x-auto');
    const prevScrollOverflow = scrollContainer ? scrollContainer.style.overflow : '';
    if (scrollContainer) scrollContainer.style.overflow = 'visible';

    await new Promise((r) => setTimeout(r, 80));

    const fullW = el.scrollWidth;
    const fullH = el.scrollHeight;

    const canvas = await html2canvas(el, {
      backgroundColor: '#080d14',
      scale: 2,
      useCORS: true,
      scrollX: -window.scrollX,
      scrollY: -window.scrollY,
      width: fullW,
      height: fullH,
      windowWidth: fullW + padding * 2,
      windowHeight: fullH + padding * 2,
      x: 0,
      y: 0
    });

    // Restore styles
    el.style.width = prevWidth;
    el.style.overflow = prevOverflowEl;
    if (scrollContainer) scrollContainer.style.overflow = prevScrollOverflow;
    document.body.style.overflow = prevOverflow;

    // Add padding around the captured image
    const padded = document.createElement('canvas');
    padded.width = canvas.width + padding * 4;
    padded.height = canvas.height + padding * 4;
    const ctx = padded.getContext('2d');
    ctx.fillStyle = '#080d14';
    ctx.fillRect(0, 0, padded.width, padded.height);
    ctx.drawImage(canvas, padding * 2, padding * 2);

    return padded;
  };

  const handleExportPNG = async () => {
    const canvas = await captureTable();
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `vendas-${getMonthName(month)}-${year}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleExportPDF = async () => {
    const canvas = await captureTable();
    if (!canvas) return;
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'px', format: [canvas.width / 2, canvas.height / 2] });
    pdf.addImage(imgData, 'PNG', 0, 0, canvas.width / 2, canvas.height / 2);
    pdf.save(`vendas-${getMonthName(month)}-${year}.pdf`);
  };

  const handleToggleDonation = (sale) => {
    if (!sale.id) return;
    updateMutation.mutate({
      id: sale.id,
      data: { additives_donation: !sale.additives_donation }
    });
  };

  return (
    <div className="p-4 md:p-8 max-w-[1600px] mx-auto space-y-6 bg-background text-foreground">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Painel de Metas do Mês</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Acompanhamento mensal — {getMonthName(month)} {year}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <MonthSelector month={month} year={year} onChange={(m, y) => {setMonth(m);setYear(y);}} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline" className="gap-1.5">
                <Download className="w-4 h-4" />
                Exportar
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleExportPNG} className="gap-2">
                <FileImage className="w-4 h-4 text-blue-400" /> Exportar PNG
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportPDF} className="gap-2">
                <FileText className="w-4 h-4 text-rose-400" /> Exportar PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button onClick={handleAddClick} size="sm" className="gap-1.5">
            <Plus className="w-4 h-4" />
            Registrar
          </Button>
        </div>
      </div>

      {isLoading ?
      <Skeleton className="h-[500px] rounded-2xl" /> :

      <div ref={tableRef}>
          <DailySalesTable
          processedSales={processedSales}
          onToggleDonation={handleToggleDonation}
          onRowClick={handleRowClick}
          monthLabel={`${getMonthName(month)} ${year}`}
          goal={goal} />
        
        </div>
      }

      {selectedDate && dialogOpen &&
      <AddSaleDialog
        key={`${selectedDate.date}-${selectedDate.id || 'new'}`}
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setSelectedDate(null);
        }}
        date={format(new Date(selectedDate.date + 'T12:00:00'), 'dd/MM/yyyy')}
        existingSale={selectedDate.id ? selectedDate : null}
        isAutoSkip={selectedDate.additives_auto_skip}
        onSave={handleSave} />

      }
    </div>);

}