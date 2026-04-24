import ReportPage from './ReportPage';

export default function ReportNonPositive() {
  return (
    <ReportPage
      title="非正面清单报表"
      description="从 ZCB_APPLY_HISTORY_NEW 导出非正面清单 Excel。"
      reportKey="non-positive"
    />
  );
}
