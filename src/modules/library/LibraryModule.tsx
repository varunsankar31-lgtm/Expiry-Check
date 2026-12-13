import LibraryScreen from '../../components/LibraryScreen';
import { useAppData, useNavigation, usePreferences } from '../../context/AppContext';

export default function LibraryModule() {
  const { soundEnabled, motionLevel } = usePreferences();
  const { direction, goHome, navigate } = useNavigation();
  const { libraryItems, libraryLoading, renameItem, deleteItem } = useAppData();

  return (
    <LibraryScreen
      items={libraryItems}
      isLoading={libraryLoading}
      soundEnabled={soundEnabled}
      motionLevel={motionLevel}
      direction={direction}
      onBack={goHome}
      onOpenScanner={() => navigate('scanner', 'forward')}
      onRenameItem={renameItem}
      onDeleteItem={deleteItem}
    />
  );
}
