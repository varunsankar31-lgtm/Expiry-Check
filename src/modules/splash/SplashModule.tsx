import SplashScreen from '../../components/SplashScreen';
import { useNavigation, usePreferences } from '../../context/AppContext';

export default function SplashModule() {
  const { soundEnabled, motionLevel } = usePreferences();
  const { completeSplash } = useNavigation();

  return (
    <SplashScreen
      soundEnabled={soundEnabled}
      motionLevel={motionLevel}
      onComplete={completeSplash}
    />
  );
}
