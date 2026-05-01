import React from 'react';
import { StyleSheet } from 'react-native';
import { Card, IconButton, ProgressBar, Text } from 'react-native-paper';
import { formatFileSize } from '../services/fileService';
import { PdfFile } from '../types';

interface Props {
  file: PdfFile;
  onOpen: () => void;
  onDelete: () => void;
}

export function FileCard({ file, onOpen, onDelete }: Props) {
  const progress = file.totalPages > 0 ? file.currentPage / file.totalPages : 0;

  return (
    <Card style={styles.card} onPress={onOpen}>
      <Card.Content>
        <Text variant="titleMedium" numberOfLines={1}>{file.name}</Text>
        <Text variant="bodySmall" style={styles.meta}>
          {formatFileSize(file.size)} · Page {file.currentPage}
          {file.totalPages > 0 ? ` of ${file.totalPages}` : ''}
        </Text>
        <ProgressBar progress={progress} style={styles.progress} />
      </Card.Content>
      <Card.Actions>
        <IconButton icon="delete-outline" onPress={onDelete} />
      </Card.Actions>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginVertical: 6 },
  meta: { marginTop: 4, opacity: 0.6 },
  progress: { marginTop: 8, borderRadius: 4 },
});
