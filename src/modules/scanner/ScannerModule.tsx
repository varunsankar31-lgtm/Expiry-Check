import ScannerScreen from '../../components/ScannerScreen';
import { useAppData, useNavigation, usePreferences } from '../../context/AppContext';

export default function ScannerModule() {
  const { soundEnabled, motionLevel } = usePreferences();
  const { direction, goHome, navigate } = useNavigation();
  const { quota, updateQuota, refreshLibrary } = useAppData();

  return (
    <ScannerScreen
      soundEnabled={soundEnabled}
      motionLevel={motionLevel}
      direction={direction}
      quota={quota}
      onQuotaUpdate={updateQuota}
      onBack={goHome}
      onOpenSettings={() => navigate('settings', 'forward')}
      onItemSaved={() => void refreshLibrary()}
    />
  );
}
