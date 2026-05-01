import { requireNativeModule } from 'expo-modules-core';

const ContentResolverModule = requireNativeModule('ContentResolver');

export function getFileName(uri: string): string | null {
  return ContentResolverModule.getFileName(uri);
}
