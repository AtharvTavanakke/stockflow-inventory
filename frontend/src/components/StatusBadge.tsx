export function StatusBadge({
  status,
}: {
  status: string;
}) {
  const map: Record<string, string> = {
    OK: 'bg-[#23866B]/10 text-[#23866B] border-[#23866B]/25',
    LOW_STOCK: 'bg-[#D99A35]/12 text-[#A87219] border-[#D99A35]/30',
    LOW: 'bg-[#D99A35]/12 text-[#A87219] border-[#D99A35]/30',
    OUT_OF_STOCK: 'bg-[#D9534F]/12 text-[#B83B37] border-[#D9534F]/30',
    OUT: 'bg-[#D9534F]/12 text-[#B83B37] border-[#D9534F]/30',
    RECEIVED: 'bg-[#23866B]/10 text-[#23866B] border-[#23866B]/25',
    COMPLETED: 'bg-[#23866B]/10 text-[#23866B] border-[#23866B]/25',
    PENDING: 'bg-[#D99A35]/12 text-[#A87219] border-[#D99A35]/30',
    INACTIVE: 'bg-[#EEEAE0] text-[#697586] border-[#E5E1D8]',
    PURCHASE: 'bg-[#4776A8]/12 text-[#335C87] border-[#4776A8]/25',
    SALE: 'bg-[#17263B]/10 text-[#17263B] border-[#17263B]/20',
    OPENING: 'bg-[#EEEAE0] text-[#17263B] border-[#E5E1D8]',
    RETURN: 'bg-[#C6A56B]/15 text-[#8A6D38] border-[#C6A56B]/35',
    ADJUSTMENT: 'bg-[#D99A35]/12 text-[#A87219] border-[#D99A35]/30',
  };

  const cls = map[status] || 'bg-[#EEEAE0] text-[#697586] border-[#E5E1D8]';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase border ${cls}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}
