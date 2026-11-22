import { Image, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../../context/AppContext';

type AvatarProps = {
  name: string;
  photoUri?: string | null;
  size?: number;
  accessibilityLabel: string;
};

function getInitials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? '').join('').toLocaleUpperCase();
}

export function Avatar({ name, photoUri, size = 48, accessibilityLabel }: AvatarProps) {
  const { theme } = useApp();

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      style={[styles.avatar, {
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: theme.colors.surfaceAlt,
        borderColor: theme.colors.border
      }]}
    >
      {photoUri ? (
        <Image source={{ uri: photoUri }} resizeMode="cover" style={styles.image} />
      ) : (
        <Text style={[theme.typography.body, styles.initials, { color: theme.colors.primary }]}>
          {getInitials(name)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { overflow: 'hidden', borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  initials: { fontWeight: '700' }
});
