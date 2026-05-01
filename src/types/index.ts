export interface PdfFile {
  id: string;
  name: string;
  uri: string;
  size: number; // bytes
  lastOpened: number; // timestamp
  currentPage: number;
  totalPages: number;
}
