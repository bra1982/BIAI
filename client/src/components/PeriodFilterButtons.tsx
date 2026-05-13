import { Button } from "@/components/ui/button";
import { format, startOfMonth, endOfMonth, subDays, subMonths, startOfWeek, endOfWeek } from "date-fns";

interface PeriodFilterButtonsProps {
  startDate: Date;
  endDate: Date;
  onStartDateChange: (date: Date) => void;
  onEndDateChange: (date: Date) => void;
}

export function PeriodFilterButtons({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
}: PeriodFilterButtonsProps) {
  const handleLast30Days = () => {
    const end = new Date();
    const start = subDays(end, 29); // Subtrai 29 dias para incluir o dia 30
    onStartDateChange(start);
    onEndDateChange(end);
  };

  const handleThisMonth = () => {
    const today = new Date();
    onStartDateChange(startOfMonth(today));
    onEndDateChange(endOfMonth(today));
  };

  const handlePreviousMonth = () => {
    const prevMonth = subMonths(new Date(), 1);
    onStartDateChange(startOfMonth(prevMonth));
    onEndDateChange(endOfMonth(prevMonth));
  };

  const handleThisWeek = () => {
    const today = new Date();
    // startOfWeek com locale pt-BR começa na segunda-feira
    const weekStart = startOfWeek(today, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(today, { weekStartsOn: 1 });
    onStartDateChange(weekStart);
    onEndDateChange(weekEnd);
  };

  const handlePreviousWeek = () => {
    const today = new Date();
    const sevenDaysAgo = subDays(today, 7);
    const weekStart = startOfWeek(sevenDaysAgo, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(sevenDaysAgo, { weekStartsOn: 1 });
    onStartDateChange(weekStart);
    onEndDateChange(weekEnd);
  };

  const isActive = (checkStart: Date, checkEnd: Date) => {
    return (
      format(startDate, "yyyy-MM-dd") === format(checkStart, "yyyy-MM-dd") &&
      format(endDate, "yyyy-MM-dd") === format(checkEnd, "yyyy-MM-dd")
    );
  };

  // Calcular datas para verificação de botão ativo
  const today = new Date();
  const last30Start = subDays(today, 29); // Consistente com handleLast30Days
  const thisMonthStart = startOfMonth(today);
  const thisMonthEnd = endOfMonth(today);
  const prevMonthStart = startOfMonth(subMonths(today, 1)); // Usar subMonths em vez de subDays
  const prevMonthEnd = endOfMonth(subMonths(today, 1));
  const thisWeekStart = startOfWeek(today, { weekStartsOn: 1 });
  const thisWeekEnd = endOfWeek(today, { weekStartsOn: 1 });
  const prevWeekStart = startOfWeek(subDays(today, 7), { weekStartsOn: 1 });
  const prevWeekEnd = endOfWeek(subDays(today, 7), { weekStartsOn: 1 });

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant={isActive(last30Start, today) ? "default" : "outline"}
        size="sm"
        onClick={handleLast30Days}
      >
        Últimos 30 dias
      </Button>
      <Button
        variant={isActive(thisMonthStart, thisMonthEnd) ? "default" : "outline"}
        size="sm"
        onClick={handleThisMonth}
      >
        Este mês
      </Button>
      <Button
        variant={isActive(prevMonthStart, prevMonthEnd) ? "default" : "outline"}
        size="sm"
        onClick={handlePreviousMonth}
      >
        Mês anterior
      </Button>
      <Button
        variant={isActive(thisWeekStart, thisWeekEnd) ? "default" : "outline"}
        size="sm"
        onClick={handleThisWeek}
      >
        Esta semana
      </Button>
      <Button
        variant={isActive(prevWeekStart, prevWeekEnd) ? "default" : "outline"}
        size="sm"
        onClick={handlePreviousWeek}
      >
        Semana anterior
      </Button>
    </div>
  );
}
