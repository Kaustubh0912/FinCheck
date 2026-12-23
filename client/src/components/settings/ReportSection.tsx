import { Icon } from "../../lib/icons";
import { SmartRangeInput } from "../SmartRangeInput";

interface ReportSectionProps {
  rangeText: string;
  onRangeChange: (value: string) => void;
  reporting: boolean;
  progressStep: number;
  onDownload: () => void;
}

export function ReportSection({
  rangeText,
  onRangeChange,
  reporting,
  progressStep,
  onDownload,
}: ReportSectionProps) {
  const buttonLabel = reporting
    ? progressStep === 0
      ? "Fetching data…"
      : progressStep === 1
      ? "Generating report…"
      : "Almost there…"
    : "Download PDF report";

  return (
    <section id="report" className="card card-panel">
      <h2 className="card-title">Report</h2>
      <SmartRangeInput value={rangeText} onChange={onRangeChange} />
      <button className="btn btn-ghost" onClick={onDownload} disabled={reporting}>
        <Icon name="download" /> {buttonLabel}
      </button>
    </section>
  );
}
