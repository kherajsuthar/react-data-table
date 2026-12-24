import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ColumnDef } from '../../types/column.types';
import type {
  ExportConfig,
  ExportDensity,
  ExportOrientation,
  ExportPaperSize,
  ExportTemplateStyle,
} from '../../types/table.types';
import { getColumnHeaderLabel, getExportableColumns } from '../../utils/exportData';
import { getColumnId } from '../../utils/getCellValue';

export interface DataTableExportDrawerProps<TData = any> {
  open: boolean;
  onClose: () => void;
  columns: ColumnDef<TData>[];
  defaultTitle?: string;
  defaultTemplateStyle?: ExportTemplateStyle;
  defaultSerialNumber?: boolean;
  onExport: (config: ExportConfig) => void;
}

const FORMAT_OPTIONS: { id: ExportConfig['format']; label: string }[] = [
  { id: 'print', label: 'Print' },
  { id: 'pdf', label: 'PDF' },
  { id: 'xlsx', label: 'Excel' },
  { id: 'csv', label: 'CSV' },
  { id: 'json', label: 'JSON' },
];

const TEMPLATE_STYLES: { id: ExportTemplateStyle; label: string; desc: string }[] = [
  { id: 'bordered', label: 'Bordered', desc: 'Full cell grid' },
  { id: 'striped', label: 'Striped', desc: 'Alternating rows' },
  { id: 'minimal', label: 'Minimal', desc: 'Clean, no borders' },
];

export const DataTableExportDrawer = <TData extends Record<string, any>>({
  open,
  onClose,
  columns,
  defaultTitle = 'Table Report',
  defaultTemplateStyle = 'bordered',
  defaultSerialNumber = true,
  onExport,
}: DataTableExportDrawerProps<TData>): React.ReactNode => {
  const exportableCols = getExportableColumns(columns);
  const allColIds = exportableCols.map((col, idx) => getColumnId(col, idx));

  const [format, setFormat] = useState<ExportConfig['format']>('print');
  const [templateStyle, setTemplateStyle] = useState<ExportTemplateStyle>(defaultTemplateStyle);
  const [paperSize, setPaperSize] = useState<ExportPaperSize>('a4');
  const [orientation, setOrientation] = useState<ExportOrientation>('landscape');
  const [density, setDensity] = useState<ExportDensity>('normal');
  const [includeSerialNumber, setIncludeSerialNumber] = useState<boolean>(defaultSerialNumber);
  const [selectedColumnIds, setSelectedColumnIds] = useState<string[]>(allColIds);

  useEffect(() => {
    setTemplateStyle(defaultTemplateStyle);
  }, [defaultTemplateStyle]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') {
    return null;
  }

  const toggleColumn = (id: string) => {
    setSelectedColumnIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = () => {
    onExport({
      format,
      templateStyle,
      paperSize,
      orientation,
      density,
      includeSerialNumber,
      selectedColumnIds: selectedColumnIds.length > 0 ? selectedColumnIds : allColIds,
      title: defaultTitle,
    });
    onClose();
  };

  const isPrintOrPdf = format === 'print' || format === 'pdf';

  return createPortal(
    <div className="rdt-drawer-backdrop" onClick={onClose} role="presentation">
      <aside
        className="rdt-drawer-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Print and Export Options"
      >
        <div className="rdt-drawer-header">
          <div>
            <h3 className="rdt-drawer-title">Print & Export Setup</h3>
            <p className="rdt-drawer-subtitle">
              Choose format, template style, page size & columns
            </p>
          </div>
          <button
            type="button"
            className="rdt-btn"
            onClick={onClose}
            aria-label="Close export drawer"
          >
            ✕
          </button>
        </div>

        <div className="rdt-drawer-body">
          {/* Format */}
          <div className="rdt-drawer-section">
            <label className="rdt-drawer-label">Output Format</label>
            <div className="rdt-drawer-pills">
              {FORMAT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFormat(opt.id)}
                  className={`rdt-drawer-pill ${format === opt.id ? 'rdt-drawer-pill-active' : ''}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Template Style & Size (for Print & PDF) */}
          {isPrintOrPdf && (
            <>
              <div className="rdt-drawer-section">
                <label className="rdt-drawer-label">Template Format</label>
                <div className="rdt-drawer-grid-3">
                  {TEMPLATE_STYLES.map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setTemplateStyle(style.id)}
                      className={`rdt-drawer-card-btn ${
                        templateStyle === style.id ? 'rdt-drawer-card-btn-active' : ''
                      }`}
                    >
                      <span className="rdt-drawer-card-title">{style.label}</span>
                      <span className="rdt-drawer-card-desc">{style.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rdt-drawer-section rdt-drawer-row-2">
                <div>
                  <label className="rdt-drawer-label">Paper Size</label>
                  <select
                    className="rdt-select rdt-drawer-select"
                    value={paperSize}
                    onChange={(e) => setPaperSize(e.target.value as ExportPaperSize)}
                  >
                    <option value="a4">A4</option>
                    <option value="letter">Letter</option>
                    <option value="legal">Legal</option>
                  </select>
                </div>

                <div>
                  <label className="rdt-drawer-label">Orientation</label>
                  <select
                    className="rdt-select rdt-drawer-select"
                    value={orientation}
                    onChange={(e) => setOrientation(e.target.value as ExportOrientation)}
                  >
                    <option value="landscape">Landscape</option>
                    <option value="portrait">Portrait</option>
                  </select>
                </div>
              </div>

              <div className="rdt-drawer-section">
                <label className="rdt-drawer-label">Density / Font Size</label>
                <div className="rdt-drawer-pills">
                  {(['compact', 'normal', 'comfortable'] as ExportDensity[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDensity(d)}
                      className={`rdt-drawer-pill ${density === d ? 'rdt-drawer-pill-active' : ''}`}
                    >
                      {d.charAt(0).toUpperCase() + d.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Column Selection */}
          <div className="rdt-drawer-section">
            <div className="rdt-drawer-label-row">
              <label className="rdt-drawer-label">
                Columns ({selectedColumnIds.length}/{allColIds.length})
              </label>
              <div className="rdt-drawer-col-actions">
                <button
                  type="button"
                  className="rdt-selection-clear"
                  onClick={() => setSelectedColumnIds(allColIds)}
                >
                  Select All
                </button>
                <button
                  type="button"
                  className="rdt-selection-clear"
                  onClick={() => setSelectedColumnIds([])}
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="rdt-drawer-col-list">
              {isPrintOrPdf && (
                <label className="rdt-menu-item-checkbox">
                  <input
                    type="checkbox"
                    className="rdt-checkbox"
                    checked={includeSerialNumber}
                    onChange={(e) => setIncludeSerialNumber(e.target.checked)}
                  />
                  <span># (Serial Number)</span>
                </label>
              )}
              {exportableCols.map((col, idx) => {
                const colId = getColumnId(col, idx);
                return (
                  <label key={colId} className="rdt-menu-item-checkbox">
                    <input
                      type="checkbox"
                      className="rdt-checkbox"
                      checked={selectedColumnIds.includes(colId)}
                      onChange={() => toggleColumn(colId)}
                    />
                    <span>{getColumnHeaderLabel(col)}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <div className="rdt-drawer-footer">
          <button type="button" className="rdt-btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="rdt-btn rdt-bulk-btn-primary"
            disabled={selectedColumnIds.length === 0}
            onClick={handleSubmit}
          >
            {format === 'print' ? 'Print Now' : `Export ${format.toUpperCase()}`}
          </button>
        </div>
      </aside>
    </div>,
    document.body
  );
};
