import { Check, Copy, Download, FileCode2, FileText, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ArchitectureAnalytics } from '../lib/architectureAnalytics';
import { ArchNode, ArchitectureStats } from '../lib/architectureEngine';
import {
  formatByteSize,
  generateJsonSpecification,
  generateMarkdownSpecification,
} from '../lib/architectureExport';

export type ExportFormat = 'markdown' | 'json';

interface ExportSpecDialogProps {
  open: boolean;
  initialFormat?: ExportFormat;
  root: ArchNode;
  selectedNode?: ArchNode;
  stats: ArchitectureStats;
  analytics: ArchitectureAnalytics;
  onClose: () => void;
}

export function ExportSpecDialog({
  open,
  initialFormat = 'markdown',
  root,
  selectedNode,
  stats,
  analytics,
  onClose,
}: ExportSpecDialogProps) {
  const [format, setFormat] = useState<ExportFormat>(initialFormat);
  const [scope, setScope] = useState<'full' | 'selected'>('full');
  const [includeAnalytics, setIncludeAnalytics] = useState(true);
  const [includeToc, setIncludeToc] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setFormat(initialFormat);
      setCopied(false);
    }
  }, [open, initialFormat]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const canScopeToSelected = Boolean(selectedNode && selectedNode.id !== root.id);
  const effectiveScopeNode =
    scope === 'selected' && canScopeToSelected && selectedNode ? selectedNode : root;

  const documentContent = useMemo(() => {
    if (!open) return '';
    if (format === 'json') {
      return generateJsonSpecification(root, stats, analytics, {
        scopeNode: effectiveScopeNode,
        includeAnalytics,
      });
    }
    return generateMarkdownSpecification(root, stats, analytics, {
      scopeNode: effectiveScopeNode,
      includeAnalytics,
      includeToc,
    });
  }, [open, format, root, stats, analytics, effectiveScopeNode, includeAnalytics, includeToc]);

  const previewInfo = useMemo(() => {
    const allLines = documentContent.split('\n');
    const maxPreviewLines = 120;
    const truncated = allLines.length > maxPreviewLines;
    return {
      totalLines: allLines.length,
      byteSize: formatByteSize(documentContent),
      previewText: truncated
        ? `${allLines.slice(0, maxPreviewLines).join('\n')}\n\n... (${(
            allLines.length - maxPreviewLines
          ).toLocaleString()} additional lines included in download)`
        : documentContent,
    };
  }, [documentContent]);

  if (!open) return null;

  const fileSlug =
    effectiveScopeNode.id === root.id
      ? 'ultimate-ai-assistant-specification'
      : effectiveScopeNode.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');

  const filename = `${fileSlug}.${format === 'json' ? 'json' : 'md'}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(documentContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  const handleDownload = () => {
    const mimeType =
      format === 'json' ? 'application/json;charset=utf-8' : 'text/markdown;charset=utf-8';
    const blob = new Blob([documentContent], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-spec-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2
              id="export-spec-title"
              className="font-display text-base font-bold text-slate-950"
            >
              Export Architecture Specification
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Download or copy a structured offline specification document in Markdown or JSON.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors focus-visible:outline-2 focus-visible:outline-sky-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Controls */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Format toggle */}
            <div className="space-y-1">
              <div className="text-xs font-medium text-slate-600">Document Format</div>
              <div
                role="group"
                aria-label="Export file format"
                className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
              >
                <button
                  type="button"
                  onClick={() => setFormat('markdown')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    format === 'markdown'
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  Markdown (.md)
                </button>
                <button
                  type="button"
                  onClick={() => setFormat('json')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    format === 'json'
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  JSON (.json)
                </button>
              </div>
            </div>

            {/* Scope toggle */}
            {canScopeToSelected && selectedNode && (
              <div className="space-y-1">
                <div className="text-xs font-medium text-slate-600">Export Scope</div>
                <div
                  role="group"
                  aria-label="Export tree scope"
                  className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
                >
                  <button
                    type="button"
                    onClick={() => setScope('full')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      scope === 'full'
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Full Tree ({stats.totalNodes})
                  </button>
                  <button
                    type="button"
                    onClick={() => setScope('selected')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap max-w-[200px] truncate ${
                      scope === 'selected'
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Selected: {selectedNode.name}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Options row */}
          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeAnalytics}
                disabled={scope === 'selected'}
                onChange={(e) => setIncludeAnalytics(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 disabled:opacity-40"
              />
              Include depth, category &amp; complexity analytics
            </label>

            {format === 'markdown' && (
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeToc}
                  onChange={(e) => setIncludeToc(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                Include Table of Contents
              </label>
            )}
          </div>
        </div>

        {/* Document Preview */}
        <div className="flex-1 min-h-0 flex flex-col px-6 py-4 space-y-2 overflow-hidden">
          <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
            <span className="truncate">{filename}</span>
            <span>
              {previewInfo.totalLines.toLocaleString()} lines · {previewInfo.byteSize}
            </span>
          </div>
          <pre className="flex-1 overflow-auto p-4 text-xs leading-relaxed font-mono bg-slate-950 text-slate-100 rounded-lg border border-slate-800 whitespace-pre-wrap break-words">
            {previewInfo.previewText}
          </pre>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-950 transition-colors"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  Copied Document
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Content
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download {format === 'json' ? 'JSON' : 'Markdown'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
