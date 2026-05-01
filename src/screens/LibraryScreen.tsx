import * as FileSystem from 'expo-file-system/legacy';
import { File } from 'expo-file-system';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { FlatList, Platform, StyleSheet, View } from 'react-native';
import { FAB, Text, useTheme } from 'react-native-paper';
import { FileCard } from '../components/FileCard';
import { Header } from '../components/Header';
import { pickPdfFile } from '../services/fileService';
import { usePdfStore } from '../store/usePdfStore';
import { PdfFile } from '../types';

export function LibraryScreen() {
  const router = useRouter();
  const { recentFiles, loadFiles, addOrUpdateFile, removeFile, pendingUri, setPendingUri, setIsExternalOpen } = usePdfStore();
  const theme = useTheme();
  const processingRef = useRef(false);

  useEffect(() => { loadFiles(); }, []);

  useEffect(() => {
    const uri = usePdfStore.getState().pendingUri;
    if (!uri || processingRef.current) return;
    processingRef.current = true;

    const process = async () => {
      try {
        setPendingUri(null);

        let name = 'document.pdf';
        try {
          if (Platform.OS === 'android' && uri.startsWith('content://')) {
            try {
              const { getFileName } = require('../../modules/content-resolver');
              const displayName = getFileName(uri);
              if (displayName && displayName.length > 0) {
                name = displayName.endsWith('.pdf') ? displayName : `${displayName}.pdf`;
              }
            } catch {}
          }
          
          if (name === 'document.pdf') {
            try {
              const file = new File(uri);
              if (file.name && file.name.length > 0 && file.name !== 'unknown' && !file.name.match(/^\d+$/)) {
                name = file.name.endsWith('.pdf') ? file.name : `${file.name}.pdf`;
              }
            } catch {}
          }
        } catch {}

        const dest = `${FileSystem.cacheDirectory ?? ''}${Date.now()}_${name}`;
        try {
          await FileSystem.copyAsync({ from: uri, to: dest });
        } catch {
          alert('Failed to copy PDF file');
          processingRef.current = false;
          return;
        }

        const info = await FileSystem.getInfoAsync(dest);

        const file: PdfFile = {
          id: dest,
          name,
          uri: dest,
          size: (info as any).size ?? 0,
          lastOpened: Date.now(),
          currentPage: 1,
          totalPages: 0,
        };

        await addOrUpdateFile(file);
        setIsExternalOpen(true);
        router.push(`/reader/${encodeURIComponent(file.id)}`);
      } catch {
        alert('Failed to open PDF file');
      } finally {
        processingRef.current = false;
      }
    };

    process();
  }, [pendingUri, setPendingUri, addOrUpdateFile, setIsExternalOpen, router]);

  const handlePick = async () => {
    const file = await pickPdfFile();
    if (file) {
      await addOrUpdateFile(file);
      router.push(`/reader/${encodeURIComponent(file.id)}`);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header title="PDF Library" />
      <FlatList
        data={recentFiles}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <FileCard
            file={item}
            onOpen={() => router.push(`/reader/${encodeURIComponent(item.id)}`)}
            onDelete={() => removeFile(item.id)}
          />
        )}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: theme.colors.onSurfaceVariant }]}>
            No PDFs yet. Tap + to import one.
          </Text>
        }
        contentContainerStyle={recentFiles.length === 0 ? styles.emptyContainer : styles.listContent}
      />
      <FAB icon="plus" style={styles.fab} onPress={handlePick} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  fab: { position: 'absolute', right: 16, bottom: 24 },
  empty: { textAlign: 'center', marginTop: 16 },
  emptyContainer: { flex: 1, justifyContent: 'center' },
  listContent: { paddingBottom: 80 },
});
