import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '@/components/Text';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/AuthProvider';
import { IconsBackdrop } from '@/components/IconsBackdrop';
import { Button, Card, Muted } from '@/components/ui';
import { MIN_TOUCH, colors, radius, spacing } from '@/theme';

type Mode = 'login' | 'register';

export default function LoginScreen() {
  const { logIn, register } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isRegister = mode === 'register';
  const canSubmit = email.trim().length > 0 && password.length >= (isRegister ? 8 : 1);

  async function submit() {
    setError(null);
    setBusy(true);
    try {
      await (isRegister ? register : logIn)(email.trim(), password);
      // The root layout redirects automatically once the session is active.
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <IconsBackdrop />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <View style={styles.header}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>K</Text>
          </View>
          <Text style={styles.brand}>Kinevo</Text>
          <Text style={styles.tagline}>Train better. Recover smarter. Stay consistent.</Text>
        </View>

        <Card style={{ backgroundColor: '#FFFFFF' }}>
          <Text accessibilityRole="header" style={styles.formTitle}>
            {isRegister ? 'Create your account' : 'Welcome back'}
          </Text>

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={colors.muted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            accessibilityLabel="Email"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder={isRegister ? 'At least 8 characters' : 'Your password'}
            placeholderTextColor={colors.muted}
            secureTextEntry
            autoCapitalize="none"
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            accessibilityLabel="Password"
            onSubmitEditing={() => canSubmit && void submit()}
          />

          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}

          <Button
            label={isRegister ? 'Create account' : 'Log in'}
            onPress={() => void submit()}
            loading={busy}
            disabled={!canSubmit}
          />
        </Card>

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setMode(isRegister ? 'login' : 'register');
            setError(null);
          }}
          style={styles.switch}
        >
          <Muted>{isRegister ? 'Already have an account? Log in' : "Don't have an account? Sign up"}</Muted>
        </Pressable>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.lg, width: '100%', maxWidth: 480, alignSelf: 'center' },
  header: { alignItems: 'center', gap: spacing.sm },
  badge: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#FFFFFF', fontSize: 36, fontWeight: '900' },
  brand: { fontSize: 30, textAlign: 'center', fontWeight: '900', letterSpacing: 2, color: colors.ink },
  tagline: { fontSize: 14, color: colors.muted, textAlign: 'center' },
  formTitle: { fontSize: 22, fontWeight: '800', color: colors.text, marginBottom: spacing.xs },
  label: { fontSize: 13, fontWeight: '600', color: colors.text },
  input: {
    minHeight: MIN_TOUCH + 4,
    borderWidth: 0,
    borderColor: colors.tile,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.tile,
  },
  error: { color: colors.danger, fontSize: 14 },
  switch: { minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', paddingHorizontal: spacing.md, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.95)' },
});
