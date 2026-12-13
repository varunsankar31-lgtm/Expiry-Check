import QAScreen from '../../components/QAScreen';
import { useNavigation, usePreferences } from '../../context/AppContext';

export default function QAModule() {
  const { soundEnabled, motionLevel } = usePreferences();
  const { direction, goHome } = useNavigation();

  return (
    <QAScreen
      soundEnabled={soundEnabled}
      motionLevel={motionLevel}
      direction={direction}
      onBack={goHome}
    />
  );
}
