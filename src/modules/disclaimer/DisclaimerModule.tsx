import DisclaimerModal from '../../components/DisclaimerModal';
import { useNavigation, usePreferences } from '../../context/AppContext';

export default function DisclaimerModule() {
  const { soundEnabled, motionLevel } = usePreferences();
  const { agreeDisclaimer, exitDisclaimer } = useNavigation();

  return (
    <DisclaimerModal
      soundEnabled={soundEnabled}
      motionLevel={motionLevel}
      onAgree={agreeDisclaimer}
      onExit={exitDisclaimer}
    />
  );
}
