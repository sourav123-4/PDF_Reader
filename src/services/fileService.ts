import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { PdfFile } from '../types';

export async function pickPdfFile(): Promise<PdfFile | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/pdf',
    copyToCacheDirectory: true,
  });

  if (result.canceled || !result.assets?.length) return null;

  const asset = result.assets[0];
  const file = new File(asset.uri);
  // asset.name from DocumentPicker is always the real display name
  const name = asset.name.endsWith('.pdf') ? asset.name : asset.name + '.pdf';

  return {
    id: asset.uri,
    name,
    uri: asset.uri,
    size: file.size ?? 0,
    lastOpened: Date.now(),
    currentPage: 1,
    totalPages: 0,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
