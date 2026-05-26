import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useAuthStore } from '../../stores/authStore';
import { Colors, Typography, Spacing, Radius } from '../../design/theme';
import { US_STATES } from '../../data/stateRequirements';

type Role = 'teen' | 'parent';

export default function SignupScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { signUp, isLoading } = useAuthStore();

  const [role, setRole] = useState<Role>('teen');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [state, setState] = useState('CA');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!firstName.trim()) errs.firstName = 'First name is required';
    if (!lastName.trim()) errs.lastName = 'Last name is required';
    if (!email.includes('@')) errs.email = 'Enter a valid email address';
    if (password.length < 8) errs.password = 'Password must be at least 8 characters';
    if (!state) errs.state = 'Please select your state';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSignup = async () => {
    if (!validate()) return;
    try {
      await signUp(email.trim().toLowerCase(), password, firstName.trim(), lastName.trim(), role, state);
      router.replace('/(auth)/onboarding');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Sign up failed';
      Alert.alert('Sign up failed', message);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View entering={FadeInDown.delay(50).springify()} style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Create account</Text>
          <Text style={styles.subtitle}>Start your driving journey today</Text>
        </Animated.View>

        {/* Role selector */}
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <Text style={styles.sectionLabel}>I am a...</Text>
          <View style={styles.roleRow}>
            {([
              { key: 'teen', emoji: '🎓', label: 'Teen Driver' },
              { key: 'parent', emoji: '👨‍👩‍👧', label: 'Parent' },
            ] as { key: Role; emoji: string; label: string }[]).map(({ key, emoji, label }) => (
              <TouchableOpacity
                key={key}
                onPress={() => setRole(key)}
                style={[styles.roleCard, role === key && styles.roleCardActive]}
              >
                <Text style={styles.roleEmoji}>{emoji}</Text>
                <Text style={[styles.roleLabel, role === key && styles.roleLabelActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.form}>
          <View style={styles.nameRow}>
            <Input
              label="First name"
              placeholder="Alex"
              value={firstName}
              onChangeText={setFirstName}
              error={errors.firstName}
              containerStyle={styles.halfField}
              autoCapitalize="words"
            />
            <Input
              label="Last name"
              placeholder="Smith"
              value={lastName}
              onChangeText={setLastName}
              error={errors.lastName}
              containerStyle={styles.halfField}
              autoCapitalize="words"
            />
          </View>
          <Input
            label="Email"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            error={errors.email}
          />
          <Input
            label="Password"
            placeholder="At least 8 characters"
            value={password}
            onChangeText={setPassword}
            isPassword
            error={errors.password}
          />

          {/* State picker (simplified) */}
          <View>
            <Text style={styles.inputLabel}>Your state</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.stateList}
            >
              {US_STATES.slice(0, 15).map(s => (
                <TouchableOpacity
                  key={s.code}
                  onPress={() => setState(s.code)}
                  style={[styles.stateChip, state === s.code && styles.stateChipActive]}
                >
                  <Text style={[styles.stateCode, state === s.code && styles.stateCodeActive]}>
                    {s.code}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={styles.stateHint}>
              Selected: {US_STATES.find(s => s.code === state)?.name ?? state}
            </Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(350).springify()} style={styles.actions}>
          <Button
            label="Create Account"
            onPress={handleSignup}
            loading={isLoading}
            fullWidth
            size="lg"
          />
          <View style={styles.loginRow}>
            <Text style={styles.loginPrompt}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
              <Text style={styles.loginLink}>Sign in</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.white },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing['2xl'],
    gap: Spacing['2xl'],
  },
  header: { gap: Spacing.sm },
  backButton: { marginBottom: Spacing.md },
  backIcon: { fontSize: 24, color: Colors.gray700 },
  title: {
    fontSize: Typography['3xl'],
    fontWeight: '800',
    color: Colors.gray900,
    letterSpacing: -1,
  },
  subtitle: { fontSize: Typography.base, color: Colors.gray500 },
  sectionLabel: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.gray700,
    marginBottom: Spacing.sm,
  },
  roleRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  roleCard: {
    flex: 1,
    alignItems: 'center',
    padding: Spacing.base,
    borderRadius: Radius.xl,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.gray50,
    gap: Spacing.sm,
  },
  roleCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  roleEmoji: { fontSize: 28 },
  roleLabel: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.gray600,
  },
  roleLabelActive: { color: Colors.primary },
  form: { gap: Spacing.base },
  nameRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  halfField: { flex: 1 },
  inputLabel: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.gray700,
    marginBottom: Spacing.sm,
  },
  stateList: {
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  stateChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    backgroundColor: Colors.gray100,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  stateChipActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
  },
  stateCode: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.gray600,
  },
  stateCodeActive: { color: Colors.primary },
  stateHint: {
    fontSize: Typography.xs,
    color: Colors.gray400,
    marginTop: Spacing.xs,
  },
  actions: { gap: Spacing.md },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginPrompt: { fontSize: Typography.base, color: Colors.gray500 },
  loginLink: {
    fontSize: Typography.base,
    color: Colors.primary,
    fontWeight: '700',
  },
});
