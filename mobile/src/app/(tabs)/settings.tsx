import { useState } from 'react';
import { Text } from '@/components/Text';

import { API_URL } from '@/api/client';
import { useAuth } from '@/auth/AuthProvider';
import { Screen } from '@/components/Screen';
import { Button, Card, Heading, Muted, Title } from '@/components/ui';
import { colors } from '@/theme';

export default function SettingsScreen() {
  const { user, logOut } = useAuth();
  const [busy, setBusy] = useState(false);

  async function handleLogOut() {
    setBusy(true);
    await logOut();
  }

  return (
    <Screen>
      <Title>Settings</Title>
      <Card tone="gray">
        <Heading>Account</Heading>
        <Muted>Signed in as</Muted>
        <Text selectable style={{ fontSize: 16, color: colors.text }}>
          {user?.email}
        </Text>
      </Card>
      <Card tone="gray">
        <Heading>About</Heading>
        <Muted>Kinevo 0.1.0</Muted>
        <Muted>API: {API_URL}</Muted>
      </Card>
      <Button label="Log out" variant="danger" onPress={() => void handleLogOut()} loading={busy} />
    </Screen>
  );
}
