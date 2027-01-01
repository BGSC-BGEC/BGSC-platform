import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import {
  StackActions,
  useFocusEffect,
  useNavigation,
  type NavigationProp,
  type ParamListBase,
} from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../../store/auth';
import { AuthTabs } from '../../src/auth/AuthTabs';
import { AuthBanner } from '../../src/auth/AuthBanner';
import { BrandMark } from '../../src/auth/BrandMark';
import { CosmicSpaceBackground, GlassCard } from '../../src/auth/CosmicSpaceView';
import { TextInput } from '../../src/forms/TextInput';
import { Checkbox } from '../../src/forms/Checkbox';
import { Button } from '../../src/components/Button';
import { Icon } from '../../src/icons/Icon';
import { Typography } from '../../src/typography/Typography';
import { FONT_FAMILIES } from '../../src/theme/typography';
import { LegalModal, type LegalDocKind } from '../../src/legal/LegalModal';

type Field = 'fullName' | 'username' | 'email' | 'password' | 'repeat';

const USERNAME = /^[a-zA-Z0-9_]{3,30}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Advisory strength rules — the backend only requires 8+ characters. */
const RULES = [
  { label: '8+ chars', test: (p: string) => p.length >= 8 },
  { label: 'Uppercase', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Number', test: (p: string) => /\d/.test(p) },
  { label: 'Symbol', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];
const STRENGTH_COPY = ['Too short', 'Weak — keep going', 'Okay — add a number or symbol', 'Good — add a symbol to make it strong', 'Strong password'];

/** Hardcoded dark-cosmic palette so the form reads on #03060f regardless of system theme. */
const DARK = {
  text: '#E8E8E8',
  muted: '#ABABAB',
  primary: '#DF7A5E',
  success: '#34D27B',
  warning: '#F59E0B',
  danger: '#FF6B5E',
  track: 'rgba(255, 255, 255, 0.14)',
  pill: 'rgba(255, 255, 255, 0.08)',
  successPill: 'rgba(52, 210, 123, 0.18)',
  glassBorder: 'rgba(255, 255, 255, 0.18)',
  glassFill: 'rgba(255, 255, 255, 0.08)',
} as const;

/** v2 Cosmic Sign Up — dark space + glass card; continues to Verify email → Get started. */
export default function RegisterScreen() {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const insets = useSafeAreaInsets();
  const { register, isLoading, error, clearError } = useAuth();

  const [form, setForm] = useState({ fullName: '', username: '', email: '', contact: '+91 ', password: '', repeat: '' });
  const [agreed, setAgreed] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocKind | null>(null);
  const [errors, setErrors] = useState<Partial<Record<Field | 'terms', string>>>({});

  // The auth error is shared across Login/Register/Restore: drop it when leaving this screen.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useFocusEffect(useCallback(() => clearError, []));

  const set = (key: keyof typeof form) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key as Field]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const passed = useMemo(() => RULES.map((r) => r.test(form.password)), [form.password]);
  const score = form.password ? passed.filter(Boolean).length : 0;
  const meterColor = score >= 4 ? DARK.success : score >= 2 ? DARK.warning : DARK.danger;

  const submit = async () => {
    clearError();
    const e: typeof errors = {};
    if (form.fullName.trim().length < 2) e.fullName = 'Enter your full name.';
    if (!USERNAME.test(form.username.trim())) e.username = '3–30 letters, numbers or underscores.';
    if (!EMAIL.test(form.email.trim())) e.email = 'Enter a valid email address.';
    if (form.password.length < 8) e.password = 'Use at least 8 characters.';
    if (form.repeat !== form.password) e.repeat = 'Passwords don’t match.';
    if (!agreed) e.terms = 'Accept the Terms to continue.';
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;

    const contact = form.contact.trim();
    const res = await register({
      fullName: form.fullName.trim(),
      username: form.username.trim(),
      email: form.email.trim(),
      password: form.password,
      contact,
    });
    // No account exists until the emailed code is verified; the phone number is saved after that.
    if (res.success && res.email) {
      navigation.navigate('VerifyEmail', { email: res.email, contact, expiresIn: res.expiresIn });
    }
  };

  return (
    <View style={styles.screen}>
      {/* Cosmic Canvas / Starfield Background */}
      <CosmicSpaceBackground showAstronaut astronautTop={insets.top + 16} astronautRight={14} />

      {/* Scrolls the focused field above the keyboard on both platforms. */}
      <KeyboardAwareScrollView
        style={styles.keyboardView}
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 40 },
        ]}
      >
        {/* Header Row */}
        <View style={styles.headerRow}>
          {navigation.canGoBack() ? (
            <Pressable
              onPress={() => navigation.goBack()}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
            >
              <Icon name="chevron-left" size={20} color={DARK.text} />
            </Pressable>
          ) : null}
          <BrandMark />
        </View>

        {/* Heading */}
        <View style={styles.heading}>
          <Typography variant="displayHero" color={DARK.text} style={styles.title}>
            Join BITS Play.
          </Typography>
          <Typography variant="body" color={DARK.muted}>
            Takes a minute. You’ll verify your email next.
          </Typography>
        </View>

        {/* Mode Tabs */}
        <AuthTabs mode="register" onChange={() => navigation.dispatch(StackActions.replace('Login'))} />

        {/* Error Banner */}
        {error ? <AuthBanner message={error} /> : null}

        {/* Glass Form Container */}
        <GlassCard style={styles.formCard}>
          <View style={styles.formFields}>
            <TextInput
              label="FULL NAME"
              value={form.fullName}
              onChangeText={set('fullName')}
              autoComplete="name"
              textContentType="name"
              error={errors.fullName}
            />
            <TextInput
              label="USERNAME"
              value={form.username}
              onChangeText={set('username')}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username-new"
              error={errors.username}
            />
            <TextInput
              label="BITS EMAIL"
              value={form.email}
              onChangeText={set('email')}
              placeholder="f2025xxxx@goa.bits-pilani.ac.in"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              error={errors.email}
            />
            <TextInput
              label="PHONE"
              value={form.contact}
              onChangeText={set('contact')}
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              helperText="We’ll send a 6-digit code to verify it later."
            />

            <View style={styles.passwordBlock}>
              <TextInput
                label="PASSWORD"
                value={form.password}
                onChangeText={set('password')}
                secureTextEntry
                autoComplete="password-new"
                textContentType="newPassword"
                error={errors.password}
              />
              <View style={styles.meter} accessibilityLabel={`Password strength: ${STRENGTH_COPY[score]}`}>
                {RULES.map((r, i) => (
                  <View
                    key={r.label}
                    style={[styles.meterBar, { backgroundColor: i < score ? meterColor : DARK.track }]}
                  />
                ))}
              </View>
              {form.password ? (
                <Typography variant="bodySmall" color={DARK.text}>
                  {STRENGTH_COPY[score]}
                </Typography>
              ) : null}
              <View style={styles.rules}>
                {RULES.map((r, i) => (
                  <View
                    key={r.label}
                    style={[styles.rule, { backgroundColor: passed[i] ? DARK.successPill : DARK.pill }]}
                  >
                    <Icon name={passed[i] ? 'check' : 'plus'} size={12} color={passed[i] ? DARK.success : DARK.muted} />
                    <Typography color={passed[i] ? DARK.text : DARK.muted} style={styles.ruleText}>
                      {r.label}
                    </Typography>
                  </View>
                ))}
              </View>
            </View>

            <TextInput
              label="REPEAT PASSWORD"
              value={form.repeat}
              onChangeText={set('repeat')}
              secureTextEntry
              autoComplete="password-new"
              error={errors.repeat}
            />

            {/* Terms & Privacy agreement */}
            <View>
              <View style={styles.termsRow}>
                <Checkbox
                  checked={agreed}
                  onChange={(v) => {
                    setAgreed(v);
                    if (errors.terms) setErrors((e) => ({ ...e, terms: undefined }));
                  }}
                />
                <View style={styles.termsCopy}>
                  <Typography variant="bodySmall" color={DARK.muted}>
                    I agree to the
                  </Typography>
                  <Pressable onPress={() => setLegalDoc('terms')} hitSlop={8} accessibilityRole="link">
                    <Typography variant="bodySmall" color={DARK.primary} style={styles.legalLink}>
                      Terms of Service
                    </Typography>
                  </Pressable>
                  <Typography variant="bodySmall" color={DARK.muted}>
                    and
                  </Typography>
                  <Pressable onPress={() => setLegalDoc('privacy')} hitSlop={8} accessibilityRole="link">
                    <Typography variant="bodySmall" color={DARK.primary} style={styles.legalLink}>
                      Privacy Policy
                    </Typography>
                  </Pressable>
                  <Typography variant="bodySmall" color={DARK.muted}>
                    .
                  </Typography>
                </View>
              </View>
              {errors.terms ? (
                <Typography variant="bodySmall" color={DARK.danger} style={styles.termsError}>
                  {errors.terms}
                </Typography>
              ) : null}
            </View>

            {/* Submit Button */}
            <Button label="Create account" onPress={submit} loading={isLoading} fullWidth />
          </View>
        </GlassCard>

        {/* Footer */}
        <View style={styles.footerWrap}>
          <Typography variant="bodySmall" color={DARK.muted} align="center">
            BITS Play · BGEC &amp; BGSC, BITS Pilani Goa
          </Typography>
        </View>
      </KeyboardAwareScrollView>
      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#03060f',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    gap: 18,
    flexGrow: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DARK.glassBorder,
    backgroundColor: DARK.glassFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  heading: {
    gap: 4,
  },
  title: {
    fontSize: 36,
    lineHeight: 46,
  },
  formCard: {
    marginTop: 4,
  },
  formFields: {
    gap: 16,
  },
  passwordBlock: {
    gap: 8,
  },
  meter: {
    flexDirection: 'row',
    gap: 4,
  },
  meterBar: {
    flex: 1,
    height: 4,
    borderRadius: 999,
  },
  rules: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 8,
    rowGap: 6,
  },
  rule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ruleText: {
    fontFamily: FONT_FAMILIES.bodySemiBold,
    fontSize: 11,
    lineHeight: 15,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  termsCopy: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 4,
    rowGap: 2,
    paddingTop: 13,
  },
  legalLink: {
    fontFamily: FONT_FAMILIES.bodySemiBold,
    textDecorationLine: 'underline',
  },
  termsError: {
    marginTop: 2,
  },
  footerWrap: {
    marginTop: 8,
    alignItems: 'center',
  },
});
