import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { AdminNavTile, AdminNavTileGrid } from '../../components/AdminNavTile';
import { AdminPageFrame } from '../../components/AdminPageFrame';
import { REPORTS } from '../../hub/hubConfig';

export function ReportsMenuPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <AdminPageFrame title={t('hub.reports')}>
      <AdminNavTileGrid>
        {REPORTS.map((report) => (
          <AdminNavTile
            key={report.id}
            label={t(report.labelKey)}
            color="#7a6034"
            onClick={() => navigate(report.to)}
          />
        ))}
      </AdminNavTileGrid>
    </AdminPageFrame>
  );
}
// Default export so the router can code-split this screen.
export default ReportsMenuPage;
