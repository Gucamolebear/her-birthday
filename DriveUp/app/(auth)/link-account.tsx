import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { useAuthStore } from '../../src/stores/authStore';
import { Colors, Typography, Spacing } from '../../src/design/theme';

export default function LinkAccountScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, linkParentTeen, generateLinkCode } = useAuthStore();
  const [code, setCode] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [loading, setLoading] = useState(false);

  const isParent = user?.role === 'parent';

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const c = await generateLinkCode();
      setGeneratedCode(c);
    } catch {
      Alert.alert('Error', 'Could not generate code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLink = async () => {
    if (code.length < 6) {
      Alert.alert('Invalid code', 'Enter the 6-character code from your teen\'s app.');
      return;
    }
    setLoading(true);
    try {
      await linkParentTeen(code.trim().toUpperCase());
      Alert.alert('Success!', 'Accounts linked successfully.', [
        { text: 'OK', onPress: () => router.replace('/(parent)') },
      ]);
    } catch {
      Alert.alert('Invalid code', 'That code is invalid or has expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 32 }]}>
      <TouchableOpacity onPress={() => router.back()} style={styles.back}>
        <Text style={styles.backIcon}>←</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Link Accounts</Text>
      <Text style={styles.subtitle}>
        Connect a teen and parent account to share progress and enable approvals.
      </Text>

      {isParent ? (
        <View style={styles.content}>
          <Card style={styles.instructionCard} bordered>
            <Text style={styles.instructionTitle}>How to link:</Text>
            <Text style={styles.instruction}>1. Ask your teen to open DriveUp</Text>
            <Text style={styles.instruction}>2. Go to Profile → Generate Link Code</Text>
            <Text style={styles.instruction}>3. Enter their 6-character code below</Text>
          </Card>
          <Input
            label="Teen's Link Code"
            placeholder="ABC123"
            value={code}
            onChangeText={t => setCode(t.toUpperCase())}
            autoCapitalize="characters"
            maxLength={6}
          />
          <Button label="Link Account" onPress={handleLink} loading={loading} fullWidth size="lg" />
        </View>
      ) : (
        <View style={styles.content}>
          <Card style={styles.instructionCard} bordered>
            <Text style={styles.instructionTitle}>How to link:</Text>
            <Text style={styles.instruction}>1. Generate your link code below</Text>
            <Text style={styles.instruction}>2. Share it with your parent</Text>
            <Text style={styles.instruction}>3. They enter it in their DriveUp app</Text>
          </Card>

          {generatedCode ? (
            <Card style={styles.codeCard}>
              <Text style={styles.codeLabel}>Your Link Code</Text>
              <Text style={styles.code}>{generatedCode}</Text>
              <Text style={styles.codeHint}>Share this with your parent. Code expires in 24 hours.</Text>
            </Card>
          ) : (
            <Button label="Generate Link Code" onPress={handleGenerate} loading={loading} fullWidth size="lg" />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.white, paddingHorizontal: Spacing['2xl'] },
  back: { marginBottom: Spacing.xl },
  backIcon: { fontSize: 24, color: Colors.gray700 },
  title: { fontSize: Typography['2xl'], fontWeight: '800', color: Colors.gray900, letterSpacing: -1 },
  subtitle: { fontSize: Typography.base, color: Colors.gray500, lineHeight: Typography.base * 1.6 },
  content: { marginTop: Spacing.xl, gap: Spacing.base },
  instructionCard: { gap: Spacing.sm, padding: Spacing.base },
  instructionTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.gray800, marginBottom: 4 },
  instruction: { fontSize: Typography.sm, color: Colors.gray600, lineHeight: Typography.sm * 1.6 },
  codeCard: { alignItems: 'center', gap: Spacing.sm },
  codeLabel: { fontSize: Typography.sm, color: Colors.gray500, fontWeight: '600' },
  code: {
    fontSize: 42,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 8,
    marginVertical: Spacing.sm,
  },
  codeHint: { fontSize: Typography.xs, color: Colors.gray400, textAlign: 'center' },
});
