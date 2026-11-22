import AsyncStorage from '@react-native-async-storage/async-storage';

const LOCAL_PROFILE_PHOTO_KEY = '@campus/profile-photo';

function getStorageKey(userId: string): string {
  return `${LOCAL_PROFILE_PHOTO_KEY}:${userId}`;
}

export function getLocalProfilePhoto(userId: string): Promise<string | null> {
  return AsyncStorage.getItem(getStorageKey(userId));
}

export async function saveLocalProfilePhoto(
  userId: string,
  photoUri: string | null
): Promise<void> {
  const key = getStorageKey(userId);
  if (photoUri === null) {
    await AsyncStorage.removeItem(key);
    return;
  }

  await AsyncStorage.setItem(key, photoUri);
}
