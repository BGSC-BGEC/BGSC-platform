import React from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';

import { AppHeader } from '../../src/components/AppHeader';
import { Avatar } from '../../src/components/Avatar';
import { Card } from '../../src/components/Card';
import { ListRow } from '../../src/components/ListRow';
import { RotatingBrandLogo } from '../../src/components/brand/RotatingBrandLogo';
import { Icon, type IconName } from '../../src/icons/Icon';
import { Typography } from '../../src/typography/Typography';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/responsive/useResponsive';

type DevLinks = Partial<Record<'github' | 'linkedin' | 'instagram' | 'website', string>>;

interface Dev {
  name: string;
  role: string;
  /** Photo URL; initials are shown without one. */
  avatarUrl?: string;
  links?: DevLinks;
}

/**
 * Fill in real GitHub / LinkedIn / Instagram URLs and avatar photos here;
 * empty links are automatically hidden so zero dead icons ever render.
 */
const DEV_TEAM: Dev[] = [
  { name: 'Nikunj Goyal', role: 'Backend' },
  { name: 'Chaitanya Ahuja', role: 'Frontend · Mobile + Web' },
  { name: 'Jeet Shah', role: 'Frontend · Mobile' },
  { name: 'Dhruvin Davada', role: 'Backend' },
  { name: 'Satyam Suman', role: 'Frontend · Web' },
];

const ABOUT_LINE =
  'The BGEC & BGSC dev team behind BITS Play — designing, building and running sports and esports for BITS Pilani Goa.';

const LINK_META: Record<keyof DevLinks, { icon: IconName; label: string }> = {
  github: { icon: 'logo-github', label: 'GitHub' },
  linkedin: { icon: 'logo-linkedin', label: 'LinkedIn' },
  instagram: { icon: 'logo-instagram', label: 'Instagram' },
  website: { icon: 'globe-outline', label: 'Website' },
};

const GRID_GAP = 12;

/** "About the devs": the team as profile cards, plus stage-aware app build info. */
export default function AboutDevs() {
  const { colors } = useTheme();
  const { gutter, contentWidth } = useResponsive();
  const cardWidth = Math.floor((Math.min(contentWidth, 720 - gutter * 2) - GRID_GAP) / 2);

  const version = Constants.expoConfig?.version ?? Constants.nativeAppVersion ?? '—';
  const build = Constants.nativeBuildVersion ?? (Platform.OS === 'web' ? 'web' : 'dev');
  const appEnv = process.env.EXPO_PUBLIC_APP_ENV ?? 'production';

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['left', 'right']}>
      <AppHeader title="About" showBackButton showMenuButton={false} showNotifications={false} />
      <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal: gutter, paddingTop: gutter }]}>
        {/* App identity — rotating BITS Play → BGEC → BGSC mark */}
        <View style={styles.intro}>
          <RotatingBrandLogo size="md" />
          <Typography variant="displayTitle" style={styles.heading}>
            Project Team
          </Typography>
          <Typography color="textMuted" style={styles.centerText}>
            {ABOUT_LINE}
          </Typography>
        </View>

        <Typography variant="h2">The team</Typography>
        <View style={styles.grid}>
          {DEV_TEAM.map((dev) => (
            <DevCard key={`${dev.name}-${dev.role}`} dev={dev} width={cardWidth} />
          ))}
        </View>

        <Typography variant="h2">App info</Typography>
        <Card>
          <ListRow icon="info-circle" title="Version" trailing={<Typography variant="mono">{version}</Typography>} />
          <ListRow icon="code-slash-outline" title="Build" trailing={<Typography variant="mono">{build}</Typography>} />
          <ListRow icon="layers-outline" title="Environment" trailing={<Typography variant="mono">{appEnv}</Typography>} />
          <ListRow
            icon={Platform.OS === 'ios' ? 'logo-apple' : Platform.OS === 'android' ? 'logo-android' : 'globe-outline'}
            title="Platform"
            trailing={<Typography variant="mono">{`${Platform.OS} ${Platform.Version ?? ''}`.trim()}</Typography>}
          />
        </Card>

        <Typography variant="caption" color="textMuted" style={styles.centerText}>
          Made with care by the BGEC &amp; BGSC dev team
        </Typography>
      </ScrollView>
    </SafeAreaView>
  );
}

function DevCard({ dev, width }: { dev: Dev; width: number }) {
  const { colors } = useTheme();
  const links = (Object.keys(LINK_META) as Array<keyof DevLinks>).filter((k) => Boolean(dev.links?.[k]?.trim()));

  return (
    <Card style={{ ...styles.devCard, width }}>
      <Avatar name={dev.name} uri={dev.avatarUrl} size={64} />
      <View style={styles.devText}>
        <Typography variant="h4" numberOfLines={1} style={styles.centerText}>
          {dev.name}
        </Typography>
        <Typography variant="caption" color="textMuted" numberOfLines={2} style={styles.centerText}>
          {dev.role}
        </Typography>
      </View>
      {links.length ? (
        <View style={styles.links}>
          {links.map((k) => (
            <Pressable
              key={k}
              onPress={() => {
                const url = dev.links?.[k];
                if (url) void Linking.openURL(url).catch(() => undefined);
              }}
              accessibilityRole="link"
              accessibilityLabel={`${dev.name} on ${LINK_META[k].label}`}
              hitSlop={6}
              style={({ pressed }) => [styles.linkBtn, pressed && styles.pressed]}
            >
              <Icon name={LINK_META[k].icon} size={20} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingBottom: 40, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center' },
  intro: { alignItems: 'center', gap: 10, paddingVertical: 10 },
  heading: { marginTop: 2 },
  centerText: { textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: GRID_GAP },
  devCard: { alignItems: 'center', gap: 10, paddingVertical: 18 },
  devText: { alignItems: 'center', gap: 2, alignSelf: 'stretch' },
  links: { flexDirection: 'row', gap: 4 },
  linkBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
});
