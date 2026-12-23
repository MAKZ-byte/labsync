import { AlertTriangle, CheckCircle2, Clock, MinusCircle, Wrench } from 'lucide-react';

interface StatusTextProps {
  status: string;
}

/**
 * Accessible status indicator combining explicit text with a crisp semantic icon.
 * Uses clean unboxed typography rather than rounded pill enclosures.
 */
export function StatusText({ status }: StatusTextProps) {
  switch (status) {
    case 'Available':
    case 'Confirmed':
    case 'Present':
    case 'Operational':
    case 'Active':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{status}</span>
        </span>
      );

    case 'Occupied':
    case 'Pending':
    case 'Late':
    case 'Needs Repair':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
          {status === 'Needs Repair' ? (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{status}</span>
        </span>
      );

    case 'Maintenance':
    case 'Under Maintenance':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-800 whitespace-nowrap">
          <Wrench className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{status}</span>
        </span>
      );

    case 'Excused':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
          <MinusCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{status}</span>
        </span>
      );

    case 'Absent':
    case 'Cancelled':
    case 'Inactive':
    case 'Retired':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 whitespace-nowrap">
          <MinusCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
  }
}
