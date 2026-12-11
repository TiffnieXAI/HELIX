import { useMemo, type ReactNode } from "react";
import { CornerUpLeft } from "lucide-react";
import type { Condition, Evaluation, Table } from "../services/types";

interface Evidence {
  rule: string;
  condition: Condition;
  label: string;
}

interface Props {
  table: Table;
  evaluation: Evaluation | null;
  stale: boolean;
  onTrace: (condition: Condition) => void;
  valueCell: (row: number) => ReactNode;
}

export default function ObservationSheet({ table, evaluation, stale, onTrace, valueCell }: Props) {
  const traces = useMemo(() => {
    const byRow = new Map<number, Evidence[]>();
    if (stale || !evaluation?.success) return byRow;
    for (const patient of evaluation.results) {
      for (const condition of patient.conditions) {
        const usedRows = new Set(condition.resolvedValues
          .filter(value => value.table === table.name && value.column === table.defaultValueColumn && value.rowIndex !== null)
          .map(value => value.rowIndex!));
        const alert = patient.actions.some(action => action.kind === "alert" && action.conditionId === condition.conditionId);
        const label = alert ? "Alert" : { TRUE: "Met", FALSE: "Not met", UNKNOWN: "Unknown" }[condition.outcome];
        for (const row of usedRows) {
          const entries = byRow.get(row) ?? [];
          entries.push({ rule: patient.ruleName, condition, label });
          byRow.set(row, entries);
        }
      }
    }
    return byRow;
  }, [table.name, table.defaultValueColumn, evaluation, stale]);
  const hasRun = Boolean(evaluation?.success && !stale);

  return <section className="observation-sheet" aria-label="Observation sheet">
    <table>
      <thead><tr><th scope="col">Patient / observed at</th><th scope="col">{table.defaultValueColumn}</th></tr></thead>
      <tbody>{table.rows.map((row, i) => <tr key={i}>
        <th scope="row"><span>{String(row[table.patientIdColumn] ?? "MISSING")}</span>
          <small>{String(row[table.timestampColumn] ?? "MISSING").replace("T", " ")}</small></th>
        <td>{valueCell(i)}
          {hasRun && (traces.get(i)?.map(({ rule, condition, label }) =>
            <button key={`${rule}/${condition.conditionId}`} className={`evidence-link ${label === "Alert" ? "alert" : ""}`}
              title={`${rule} · ${condition.conditionText}`} aria-label={`${label} for ${row[table.patientIdColumn]}: show condition in ${rule}`}
              onClick={() => onTrace(condition)}>{label}<CornerUpLeft size={12} /></button>)
            ?? <small className="unused-reading">Unused in conditions</small>)}
        </td>
      </tr>)}</tbody>
    </table>
    {!table.rows.length && <p className="sheet-note">This table has no observations.</p>}
    {stale && <p className="sheet-note">Inputs changed. Run again to trace these readings.</p>}
  </section>;
}
