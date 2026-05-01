import { Redirect } from 'expo-router';

// Catch any unmatched routes (e.g. raw content:// URIs from Android intents)
// and redirect to the library. The _layout.tsx Linking handler will take over.
export default function NotFound() {
  return <Redirect href="/" />;
}
