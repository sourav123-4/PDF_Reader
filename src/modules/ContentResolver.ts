import { NativeModules } from 'react-native';

interface ContentResolverModule {
  getFileName(uri: string): string | null;
}

const { ContentResolver } = NativeModules;

export default ContentResolver as ContentResolverModule;
