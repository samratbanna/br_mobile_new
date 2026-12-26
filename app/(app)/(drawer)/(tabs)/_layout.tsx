import React from 'react';
import {Tabs} from 'expo-router';
import type {BottomTabBarProps} from 'expo-router/tabs';
import {Pressable, Text, View} from 'react-native';
import {
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  House,
  LucideIcon,
  UsersRound,
} from 'lucide-react-native';
import {fonts, palette, shadows} from '~/lib/theme';

import {Press} from '~/components/ds';
import {useTaskVisibility} from '~/hooks/useTaskVisibility';
/**
 * Redesign: floating tab bar. Active tab = dark pill + label, baaki sirf icon.
 * Profile tab bar me nahi dikhta (Home header ke avatar se khulta hai).
 * Tasks tab tabhi dikhta hai jab user ke paas koi task ho.
 */
const TAB_ICONS: Record<string, LucideIcon> = {
  index: House,
  leads: UsersRound,
  task: ClipboardCheck,
  meeting: CalendarDays,
  videos: GraduationCap,
};

function FloatingTabBar({state, descriptors, navigation}: BottomTabBarProps) {
  const {showTasks} = useTaskVisibility();
  const visible = state.routes.filter(r => TAB_ICONS[r.name] && (r.name !== 'task' || showTasks));
  // Profile (hidden) khula ho to bhi bar dikhe, bas koi tab active na ho
  const activeKey = state.routes[state.index]?.key;

  return (
    <View
      pointerEvents="box-none"
      style={{position: 'absolute', left: 14, right: 14, bottom: 14}}>
      <View
        accessibilityRole="tablist"
        style={{
          height: 66,
          borderRadius: 24,
          backgroundColor: palette.surface,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 10,
          ...shadows.floating,
        }}>
        {visible.map(route => {
          const {options} = descriptors[route.key];
          const label = (options.title ?? route.name) as string;
          const focused = route.key === activeKey;
          const Icon = TAB_ICONS[route.name];
          const onPress = () => {
            const event = navigation.emit({type: 'tabPress', target: route.key, canPreventDefault: true});
            if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
          };
          return (
            <Press
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={focused ? {selected: true} : {}}
              onPress={onPress}
              onLongPress={() => navigation.emit({type: 'tabLongPress', target: route.key})}
              style={({pressed}) => ({
                height: 46,
                minWidth: 46,
                paddingHorizontal: focused ? 14 : 12,
                borderRadius: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                backgroundColor: focused ? palette.ink : 'transparent',
                opacity: pressed ? 0.8 : 1,
              })}>
              <Icon size={21} color={focused ? '#fff' : palette.faint} strokeWidth={2} />
              {focused ? (
                <Text style={{fontFamily: fonts.bold, fontSize: 13, color: '#fff'}}>{label}</Text>
              ) : null}
            </Press>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs tabBar={props => <FloatingTabBar {...props} />} screenOptions={{headerShown: false}}>
      <Tabs.Screen name="index" options={{title: 'Home'}} />
      <Tabs.Screen name="leads" options={{title: 'Leads'}} />
      <Tabs.Screen name="task" options={{title: 'Tasks'}} />
      <Tabs.Screen name="meeting" options={{title: 'Meetings'}} />
      {/* purana "Videos" route — ab "Learn" (staff trainings) */}
      <Tabs.Screen name="videos" options={{title: 'Learn'}} />
      {/* Profile tab bar me nahi — Home header ke avatar se khulta hai */}
      <Tabs.Screen name="profile" options={{title: 'Profile', href: null}} />
    </Tabs>
  );
}
