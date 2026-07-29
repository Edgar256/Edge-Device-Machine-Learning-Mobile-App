import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {Activity, RefreshCw, User} from 'lucide-react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {shadow, theme} from '../theme';

export type TabId = 'profile' | 'diagnose' | 'sync';

type Props = {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
};

const ICON_SIZE = 20;

const TABS: {
  id: TabId;
  label: string;
  Icon: typeof User;
  iconSize?: number;
}[] = [
  {id: 'profile', label: 'Profile', Icon: User},
  {id: 'diagnose', label: 'Diagnose', Icon: Activity, iconSize: ICON_SIZE * 1.5},
  {id: 'sync', label: 'Sync', Icon: RefreshCw},
];

export function BottomNav({activeTab, onTabChange}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrap, {paddingBottom: Math.max(insets.bottom, 8)}]}>
      {TABS.map(({id, label, Icon, iconSize = ICON_SIZE}) => {
        const active = activeTab === id;
        const color = active ? theme.colors.primary : theme.colors.textMuted;
        return (
          <Pressable
            key={id}
            style={styles.item}
            onPress={() => onTabChange(id)}
            accessibilityRole="tab"
            accessibilityState={{selected: active}}>
            <Icon size={iconSize} color={color} strokeWidth={2} />
            <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    backgroundColor: theme.colors.card,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: 10,
    ...shadow.card,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  labelActive: {
    color: theme.colors.primary,
  },
});
