import React from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Typography } from '../typography/Typography';
import { Button } from '../components/Button';
import { Icon } from '../icons/Icon';
import { useTheme } from '../theme/ThemeProvider';
import { FONT_FAMILIES } from '../theme/typography';

export const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL || 'https://bgec.in/privacy';
export const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL || 'https://bgec.in/terms';

export type LegalDocKind = 'privacy' | 'terms';

interface Section {
  heading: string;
  body: string;
}

const PRIVACY_SECTIONS: Section[] = [
  {
    heading: '1. Data Fiduciary & Scope (Indian Law)',
    body: 'BITS Play (https://bgec.in) is operated by BGEC and BGSC at BITS Pilani K.K. Birla Goa Campus, Goa 403726, India. We process data in accordance with India’s Digital Personal Data Protection Act, 2023 (DPDP Act) and the Information Technology Act, 2000.',
  },
  {
    heading: '2. Data We Collect',
    body: 'We collect only the information needed for campus sports, esports, and leagues: name, username, email, hashed password (or Google OAuth ID), optional verified phone number, avatar, bio, event registrations, match/auction records, challenge proofs, uploaded media, and push notification tokens.',
  },
  {
    heading: '3. No Sale of Data & Infrastructure Processors',
    body: 'We never sell your personal data or run third-party ads. Data is processed strictly for authentication, tournaments, leaderboards, and club alerts using Cloudflare, Zoho ZeptoMail India, 2Factor.in, Google (OAuth/FCM), and Expo.',
  },
  {
    heading: '4. Account Deletion & 45-Day Grace Period',
    body: 'Delete your account anytime inside BITS Play via Profile → Settings & Privacy → Delete Account, or by emailing support@bgec.in. Accounts enter a 45-day self-service restore window before permanent erasure of personal identifiers and anonymization of historical match records.',
  },
  {
    heading: '5. Grievance Officer (IT Rules, 2021 & DPDP Act)',
    body: 'Contact our Grievance Officer (BGEC & BGSC Technical Committee, BITS Pilani Goa) at support@bgec.in. Requests are acknowledged within 48 hours and resolved within 15 days. Governed by the laws of India (Goa jurisdiction).',
  },
];

const TERMS_SECTIONS: Section[] = [
  {
    heading: '1. Acceptance & Eligibility',
    body: 'By using BITS Play, you agree to these Terms under the Indian Contract Act, 1872 and IT Act, 2000. BITS Play serves the BITS Pilani Goa community and authorized invited participants.',
  },
  {
    heading: '2. Virtual Points & Fair Play',
    body: 'All points, auction purses, leaderboard investments, and player ratings are strictly virtual with zero monetary value — no real-money gaming or wagering exists. Cheating, falsified proofs, or match-fixing may result in disqualification or account suspension.',
  },
  {
    heading: '3. User Content & IT Rules, 2021',
    body: 'Do not upload unlawful, defamatory, obscene, harassing, or infringing content, or attempt to disrupt or scrape the platform. Club moderators may reject or remove violating media or suspend offending accounts.',
  },
  {
    heading: '4. Disclaimers & Governing Law',
    body: 'BITS Play is a non-commercial student platform provided "as is." Physical sports participation is voluntary and at your own risk. Governed by Indian law with exclusive jurisdiction of competent courts in Goa, India. Contact: support@bgec.in.',
  },
];

export interface LegalModalProps {
  doc: LegalDocKind | null;
  onClose: () => void;
}

/** In-app readable Privacy Policy & Terms of Service modal with one-tap link to bgec.in. */
export function LegalModal({ doc, onClose }: LegalModalProps) {
  const { colors } = useTheme();
  const isPrivacy = doc === 'privacy';
  const title = isPrivacy ? 'Privacy Policy' : 'Terms of Service';
  const url = isPrivacy ? PRIVACY_URL : TERMS_URL;
  const sections = isPrivacy ? PRIVACY_SECTIONS : TERMS_SECTIONS;

  return (
    <Modal visible={doc !== null} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View style={styles.headerText}>
            <Typography variant="h3" color="text">
              {title}
            </Typography>
            <Typography variant="caption" color="textMuted">
              BITS Play · BGEC &amp; BGSC (Indian Law · DPDP Act, 2023)
            </Typography>
          </View>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
          >
            <Icon name="x" size={22} color="text" />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          {sections.map((s) => (
            <View key={s.heading} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Typography color="text" style={styles.heading}>
                {s.heading}
              </Typography>
              <Typography color="textMuted" style={styles.text}>
                {s.body}
              </Typography>
            </View>
          ))}
        </ScrollView>

        <View style={[styles.footer, { borderTopColor: colors.border }]}>
          <Button
            label={`Open full ${title.toLowerCase()} on bgec.in`}
            variant="outline"
            fullWidth
            onPress={() => void Linking.openURL(url).catch(() => undefined)}
          />
          <Button label="Done" fullWidth onPress={onClose} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerText: { flex: 1, gap: 2 },
  closeBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  body: { padding: 20, gap: 12 },
  card: {
    padding: 16,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  heading: { fontFamily: FONT_FAMILIES.bodySemiBold, fontSize: 15, lineHeight: 21 },
  text: { fontSize: 13.5, lineHeight: 20 },
  footer: {
    padding: 16,
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
