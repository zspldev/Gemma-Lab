import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { AttachedFile, formatFileSize } from '@/lib/file-processor';
import { Paperclip, X, FileText, FileCode, File, Image, Music, Loader2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

const ACCEPT_ALL =
  'text/*,' +
  'application/pdf,' +
  'application/json,' +
  'application/xml,' +
  'image/*,' +
  'audio/*,' +
  '.md,.csv,.yaml,.yml,.toml,.dockerfile,.env,.sh,.bash,.zsh,.fish,' +
  '.js,.jsx,.ts,.tsx,.py,.go,.rs,.java,.c,.cpp,.cs,.rb,.php,.swift,.kt,' +
  '.sql,.r,.scala,.lua,.dart,.zig';

function FileIcon({ category }: { category: AttachedFile['category'] }) {
  switch (category) {
    case 'image': return <Image className="w-3.5 h-3.5" />;
    case 'audio': return <Music className="w-3.5 h-3.5" />;
    case 'pdf': return <FileText className="w-3.5 h-3.5" />;
    case 'code': return <FileCode className="w-3.5 h-3.5" />;
    case 'data': return <FileText className="w-3.5 h-3.5" />;
    default: return <File className="w-3.5 h-3.5" />;
  }
}

function categoryColor(category: AttachedFile['category']) {
  switch (category) {
    case 'image': return 'text-violet-400 bg-violet-500/10 border-violet-500/20';
    case 'audio': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
    case 'pdf': return 'text-red-400 bg-red-500/10 border-red-500/20';
    case 'code': return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20';
    case 'data': return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
    default: return 'text-muted-foreground bg-muted border-border';
  }
}

interface FileChipProps {
  file: AttachedFile;
  onRemove: (id: string) => void;
}

function FileChip({ file, onRemove }: FileChipProps) {
  const color = categoryColor(file.category);
  return (
    <div className={cn('group flex flex-col gap-1 rounded-lg border p-2 text-xs transition-colors', color)}>
      <div className="flex items-center gap-1.5 max-w-[200px]">
        <FileIcon category={file.category} />
        <span className="truncate font-medium">{file.name}</span>
        <button
          onClick={() => onRemove(file.id)}
          className="ml-auto shrink-0 opacity-50 hover:opacity-100 transition-opacity"
          aria-label="Remove file"
        >
          <X className="w-3 h-3" />
        </button>
      </div>
      <span className="opacity-60 pl-5">{formatFileSize(file.size)} · {file.category}</span>

      {file.category === 'audio' && file.blobUrl && (
        <audio
          src={file.blobUrl}
          controls
          className="h-7 w-full mt-1 rounded"
          style={{ colorScheme: 'dark' }}
        />
      )}

      {file.category === 'image' && (
        <img
          src={file.content}
          alt={file.name}
          className="mt-1 max-h-20 rounded object-cover"
        />
      )}
    </div>
  );
}

interface FileUploadProps {
  files: AttachedFile[];
  onAttach: (files: FileList | File[]) => Promise<void>;
  onRemove: (id: string) => void;
  onClear: () => void;
  processing?: boolean;
  error?: string | null;
  className?: string;
  buttonSize?: 'sm' | 'icon';
  label?: string;
}

export function FileUpload({
  files,
  onAttach,
  onRemove,
  onClear,
  processing,
  error,
  className,
  buttonSize = 'sm',
  label = 'Attach Files',
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onAttach(e.target.files);
      e.target.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files.length > 0) onAttach(e.dataTransfer.files);
  };

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center gap-2 flex-wrap">
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT_ALL}
          className="hidden"
          onChange={handleChange}
        />

        <Button
          variant="outline"
          size={buttonSize === 'icon' ? 'icon' : 'sm'}
          className="gap-2 shrink-0"
          onClick={() => inputRef.current?.click()}
          disabled={processing}
          title="Attach files (text, code, PDF, images, audio)"
        >
          {processing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Paperclip className="w-4 h-4" />
          )}
          {buttonSize !== 'icon' && <span>{processing ? 'Processing...' : label}</span>}
        </Button>

        {files.length > 1 && (
          <Button variant="ghost" size="sm" onClick={onClear} className="text-xs text-muted-foreground h-7 px-2">
            Clear all
          </Button>
        )}

        {error && (
          <div className="flex items-center gap-1 text-destructive text-xs">
            <AlertCircle className="w-3 h-3" />
            {error}
          </div>
        )}
      </div>

      {files.length > 0 && (
        <div
          className="flex flex-wrap gap-2"
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          {files.map((f) => (
            <FileChip key={f.id} file={f} onRemove={onRemove} />
          ))}
        </div>
      )}

      {files.length === 0 && (
        <div
          className="border border-dashed border-border rounded-lg px-4 py-2 text-xs text-muted-foreground/50 transition-colors hover:border-primary/30 cursor-pointer"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          Drop files here or click Attach — supports text, code, PDF, images, audio
        </div>
      )}
    </div>
  );
}
