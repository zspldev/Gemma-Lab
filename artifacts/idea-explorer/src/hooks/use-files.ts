import { useState, useCallback } from 'react';
import { processFile, buildFileContext, AttachedFile } from '@/lib/file-processor';

export type { AttachedFile };

export function useFiles() {
  const [files, setFiles] = useState<AttachedFile[]>([]);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const attachFiles = useCallback(async (fileList: FileList | File[]) => {
    setProcessing(true);
    setError(null);
    const incoming = Array.from(fileList);
    try {
      const processed = await Promise.all(incoming.map(processFile));
      setFiles((prev) => [...prev, ...processed]);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to process file');
    } finally {
      setProcessing(false);
    }
  }, []);

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => {
      const file = prev.find((f) => f.id === id);
      if (file?.blobUrl) URL.revokeObjectURL(file.blobUrl);
      return prev.filter((f) => f.id !== id);
    });
  }, []);

  const clearFiles = useCallback(() => {
    setFiles((prev) => {
      prev.forEach((f) => { if (f.blobUrl) URL.revokeObjectURL(f.blobUrl); });
      return [];
    });
  }, []);

  const getContext = useCallback(() => buildFileContext(files), [files]);

  return { files, attachFiles, removeFile, clearFiles, getContext, processing, error };
}
