export type FileCategory = 'text' | 'code' | 'pdf' | 'image' | 'audio' | 'data';

export type AttachedFile = {
  id: string;
  name: string;
  category: FileCategory;
  content: string;
  mimeType: string;
  size: number;
  blobUrl?: string;
  base64?: string; // pure base64 for image files (no data URL prefix)
};

const CODE_EXTENSIONS = new Set([
  'js', 'jsx', 'ts', 'tsx', 'py', 'go', 'rs', 'java', 'c', 'cpp', 'cs',
  'rb', 'php', 'swift', 'kt', 'sh', 'bash', 'zsh', 'fish', 'sql', 'r',
  'scala', 'lua', 'dart', 'zig', 'toml', 'yaml', 'yml', 'dockerfile'
]);

const DATA_EXTENSIONS = new Set(['json', 'csv', 'xml', 'html', 'htm', 'css', 'svg']);

function getCategory(file: File): FileCategory {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('audio/') || ['mp3','wav','ogg','m4a','aac','flac','opus','weba'].includes(ext)) return 'audio';
  if (file.type === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (CODE_EXTENSIONS.has(ext)) return 'code';
  if (DATA_EXTENSIONS.has(ext)) return 'data';
  return 'text';
}

function readAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function extractPdfText(file: File): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).href;

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const texts: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item: any) => ('str' in item ? item.str : ''))
      .join(' ');
    texts.push(`[Page ${i}]\n${pageText}`);
  }

  return texts.join('\n\n');
}

export async function processFile(file: File): Promise<AttachedFile> {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const category = getCategory(file);

  let content = '';
  let blobUrl: string | undefined;
  let base64: string | undefined;

  switch (category) {
    case 'pdf':
      content = await extractPdfText(file);
      break;
    case 'image': {
      const dataUrl = await readAsDataURL(file);
      content = dataUrl; // keep full data URL for thumbnail display
      // strip the "data:image/...;base64," prefix to get raw base64
      base64 = dataUrl.split(',')[1];
      break;
    }
    case 'audio':
      blobUrl = URL.createObjectURL(file);
      content = blobUrl;
      break;
    default:
      content = await readAsText(file);
  }

  return { id, name: file.name, category, content, mimeType: file.type, size: file.size, blobUrl, base64 };
}

export function buildFileContext(files: AttachedFile[]): string {
  if (files.length === 0) return '';

  const nonImageFiles = files.filter((f) => f.category !== 'image');
  if (nonImageFiles.length === 0) return '';

  const parts = nonImageFiles.map((f) => {
    switch (f.category) {
      case 'audio':
        return `[Attached audio: ${f.name} — audio transcription is not supported locally.]`;
      case 'pdf':
        return `--- PDF: ${f.name} (extracted text) ---\n${f.content}\n---`;
      default:
        return `--- File: ${f.name} ---\n${f.content}\n---`;
    }
  });

  return `The following files are attached as context:\n\n${parts.join('\n\n')}\n\n`;
}

export function extractImageBase64s(files: AttachedFile[]): string[] {
  return files
    .filter((f) => f.category === 'image' && f.base64)
    .map((f) => f.base64!);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
