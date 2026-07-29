import React, {useCallback, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {BottomNav, type TabId} from '../components/BottomNav';
import type {User} from '../auth/types';
import {DiagnoseScreen} from './DiagnoseScreen';
import {ProfileScreen} from './ProfileScreen';
import {SyncScreen} from './SyncScreen';
import {theme} from '../theme';

type Props = {
  user: User | null;
  onLogout: () => void;
};

export function MainApp({user, onLogout}: Props) {
  const [activeTab, setActiveTab] = useState<TabId>('diagnose');
  const [hideNav, setHideNav] = useState(false);
  const [statsRefreshKey, setStatsRefreshKey] = useState(0);

  const bumpStats = useCallback(() => {
    setStatsRefreshKey(key => key + 1);
  }, []);

  const handleSubScreenChange = useCallback((overlay: boolean) => {
    setHideNav(overlay);
  }, []);

  return (
    <View style={styles.root}>
      <View style={styles.content}>
        {activeTab === 'profile' ? (
          <ProfileScreen
            user={user}
            refreshKey={statsRefreshKey}
            onLogout={onLogout}
          />
        ) : activeTab === 'sync' ? (
          <SyncScreen
            refreshKey={statsRefreshKey}
            onRecordsSynced={bumpStats}
          />
        ) : (
          <DiagnoseScreen
            user={user}
            onRecordSaved={bumpStats}
            onSubScreenChange={handleSubScreenChange}
          />
        )}
      </View>
      {!hideNav ? (
        <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  content: {
    flex: 1,
  },
});
