import SettingsScreen from '../../components/SettingsScreen';
import { useAppData, useNavigation, usePreferences } from '../../context/AppContext';

export default function SettingsModule() {
  const {
    username,
    avatarImage,
    theme,
    textSize,
    fontFamily,
    motionLevel,
    soundEnabled,
    vibrationEnabled,
    setUsername,
    setAvatarImage,
    setTheme,
    setTextSize,
    setFontFamily,
    setMotionLevel,
    setSoundEnabled,
    setVibrationEnabled,
  } = usePreferences();
  const { direction, goHome, openDisclaimerReview } = useNavigation();
  const { quota, libraryItems, clearAllData } = useAppData();

  return (
    <SettingsScreen
      username={username}
      avatarImage={avatarImage}
      theme={theme}
      textSize={textSize}
      fontFamily={fontFamily}
      motionLevel={motionLevel}
      soundEnabled={soundEnabled}
      vibrationEnabled={vibrationEnabled}
      quota={quota}
      libraryItems={libraryItems}
      direction={direction}
      onBack={goHome}
      onChangeUsername={setUsername}
      onChangeAvatar={setAvatarImage}
      onChangeTheme={setTheme}
      onChangeTextSize={setTextSize}
      onChangeFontFamily={setFontFamily}
      onChangeMotionLevel={setMotionLevel}
      onChangeSoundEnabled={setSoundEnabled}
      onChangeVibrationEnabled={setVibrationEnabled}
      onClearAllData={clearAllData}
      onOpenDisclaimer={openDisclaimerReview}
    />
  );
}
