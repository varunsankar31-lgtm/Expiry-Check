import HomeScreen from '../../components/HomeScreen';
import { useNavigation, usePreferences } from '../../context/AppContext';
import { prefetchScreenModule } from '../registry';

export default function HomeModule() {
  const { soundEnabled, motionLevel } = usePreferences();
  const { direction, navigate } = useNavigation();

  return (
    <HomeScreen
      soundEnabled={soundEnabled}
      motionLevel={motionLevel}
      direction={direction}
      onPrefetch={(target) => prefetchScreenModule(target)}
      onNavigate={(target) => navigate(target, 'forward')}
    />
  );
}
