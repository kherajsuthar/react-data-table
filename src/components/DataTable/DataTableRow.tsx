import React, { useRef } from 'react';
import type { ColumnDef, ColumnPinPosition, RowAction } from '../../types/column.types';
import type { ActionsPlacement } from '../../types/table.types';
import { DataTableCell } from './DataTableCell';
import { DataTableActions, type DataTableActionsHandle } from './DataTableActions';
import { getColumnId } from '../../utils/getCellValue';

export interface DataTableRowProps<TData = any> {
  row: TData;
  rowIndex: number;
  columns: ColumnDef<TData>[];
  enableRowSelection?: boolean;
  hoverSelect?: boolean;
  isSelected?: boolean;
  onToggleSelect?: () => void;
  serialNumber?: boolean;
  serialIndex?: number;
  actions?: RowAction<TData>[] | ((row: TData, index: number) => RowAction<TData>[]);
  pinActions?: boolean;
  actionsPlacement?: ActionsPlacement;
  actionsButtonLabel?: React.ReactNode;
  onRowClick?: (row: TData, index: number) => void;
  onRowContextMenu?: (row: TData, index: number, event: React.MouseEvent) => void;
  enableContextMenu?: boolean;
  rowClassName?: string | ((row: TData, index: number) => string);
  getPinPosition?: (columnId: string) => ColumnPinPosition;
  getStickyOffset?: (columnId: string) => number | undefined;
  isLastPinnedLeft?: (columnId: string) => boolean;
  isFirstPinnedRight?: (columnId: string) => boolean;
}

export const DataTableRow = <TData extends Record<string, any>>({
  row,
  rowIndex,
  columns,
  enableRowSelection = false,
  hoverSelect = false,
  isSelected = false,
  onToggleSelect,
  serialNumber = false,
  serialIndex,
  actions,
  pinActions = false,
  actionsPlacement = 'end',
  actionsButtonLabel = 'Actions',
  onRowClick,
  onRowContextMenu,
  enableContextMenu = true,
  rowClassName,
  getPinPosition,
  getStickyOffset,
  isLastPinnedLeft,
  isFirstPinnedRight,
}: DataTableRowProps<TData>): React.ReactNode => {
  const rowRef = useRef<HTMLTableRowElement>(null);
  const actionsRef = useRef<DataTableActionsHandle>(null);

  const customRowClass =
    typeof rowClassName === 'function' ? rowClassName(row, rowIndex) : rowClassName || '';

  const isClickable = !!onRowClick;

  const handleRowClick = (e: React.MouseEvent) => {
    // Avoid triggering row click when clicking on inputs, buttons, links, etc.
    const target = e.target as HTMLElement;
    if (
      target.closest('button') ||
      target.closest('input') ||
      target.closest('a') ||
      target.closest('.rdt-actions-container') ||
      target.closest('.rdt-copy-btn')
    ) {
      return;
    }
    onRowClick?.(row, rowIndex);
  };

  const handleRowContextMenu = (e: React.MouseEvent) => {
    onRowContextMenu?.(row, rowIndex, e);

    if (actions && enableContextMenu !== false) {
      const target = e.target as HTMLElement;
      // Do not hijack context menu on editable text fields
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        return;
      }

      e.preventDefault();
      e.stopPropagation();
      actionsRef.current?.openAtCoords(e.clientX, e.clientY);
    }
  };

  const useHoverSelect = hoverSelect && enableRowSelection && serialNumber;
  const showDedicatedSelection = enableRowSelection && !useHoverSelect;
  const displayIndex = serialIndex !== undefined ? serialIndex : rowIndex + 1;
  const leadingOffset =
    actions && actionsPlacement === 'floating-start'
      ? 96
      : actions && actionsPlacement === 'start'
        ? 64
        : 0;

  return (
    <tr
      ref={rowRef}
      className={`rdt-tr ${isSelected ? 'rdt-tr-selected' : ''} ${isClickable ? 'rdt-tr-clickable' : ''} ${customRowClass}`}
      onClick={handleRowClick}
      onContextMenu={handleRowContextMenu}
    >
      {/* 0. Floating Start Actions Pill OR Start Actions Cell (pinned left so it never scrolls horizontally) */}
      {actions && actionsPlacement === 'floating-start' && (
        <td className="rdt-td-floating-actions rdt-no-print">
          <div className="rdt-floating-action-wrap">
            <DataTableActions
              ref={actionsRef}
              actions={actions}
              row={row}
              rowIndex={rowIndex}
              rowRef={rowRef}
              triggerLabel={actionsButtonLabel}
            />
            <span className="rdt-floating-connector" aria-hidden="true" />
          </div>
        </td>
      )}
      {actions && actionsPlacement === 'start' && (
        <td
          className="rdt-td rdt-td-actions rdt-pinned-left rdt-no-print"
          style={{ left: 0, width: 64, minWidth: 64, textAlign: 'center', padding: '6px 8px' }}
        >
          <DataTableActions
            ref={actionsRef}
            actions={actions}
            row={row}
            rowIndex={rowIndex}
            rowRef={rowRef}
          />
        </td>
      )}

      {/* 1. Row Selection Checkbox */}
      {showDedicatedSelection && (
        <td
          className={`rdt-td rdt-td-selection rdt-pinned-left rdt-no-print ${
            isLastPinnedLeft?.('__rdt_selection') ? 'rdt-pinned-last-left' : ''
          }`}
          style={{ left: leadingOffset, width: 44, minWidth: 44 }}
        >
          <input
            type="checkbox"
            className="rdt-checkbox"
            checked={isSelected}
            onChange={(e) => {
              e.stopPropagation();
              onToggleSelect?.();
            }}
            aria-label={`Select row ${rowIndex + 1}`}
          />
        </td>
      )}

      {/* 2. Serial Number Column (hosts hover-select checkbox when hoverSelect is enabled) */}
      {serialNumber && (
        <td
          className={`rdt-td rdt-td-serial rdt-pinned-left ${
            useHoverSelect ? `rdt-hover-select-cell ${isSelected ? 'rdt-hover-select-active' : ''}` : ''
          } ${isLastPinnedLeft?.('__rdt_serial') ? 'rdt-pinned-last-left' : ''}`}
          style={{
            left: leadingOffset + (showDedicatedSelection ? 44 : 0),
            width: 56,
            minWidth: 56,
            textAlign: 'center',
            color: 'var(--rdt-text-muted)',
            fontWeight: 500,
          }}
        >
          {useHoverSelect ? (
            <div className="rdt-hover-select-inner">
              <span className="rdt-serial-num">{displayIndex}</span>
              <input
                type="checkbox"
                className="rdt-checkbox rdt-hover-checkbox"
                checked={isSelected}
                onChange={(e) => {
                  e.stopPropagation();
                  onToggleSelect?.();
                }}
                aria-label={`Select row ${rowIndex + 1}`}
              />
            </div>
          ) : (
            displayIndex
          )}
        </td>
      )}

      {/* 3. Data Columns */}
      {columns.map((column, colIdx) => {
        const colId = getColumnId(column, colIdx);
        const pin = getPinPosition ? getPinPosition(colId) : false;
        const stickyOffset = getStickyOffset ? getStickyOffset(colId) : undefined;
        const isLastLeft = isLastPinnedLeft ? isLastPinnedLeft(colId) : false;
        const isFirstRight = isFirstPinnedRight ? isFirstPinnedRight(colId) : false;

        return (
          <DataTableCell
            key={colId}
            column={column}
            row={row}
            rowIndex={rowIndex}
            pinPosition={pin}
            stickyOffset={stickyOffset}
            isLastPinnedLeft={isLastLeft}
            isFirstPinnedRight={isFirstRight}
          />
        );
      })}

      {/* 4. Actions Column (end) */}
      {actions && actionsPlacement === 'end' && (
        <td
          className={`rdt-td rdt-td-actions rdt-no-print ${
            pinActions ? `rdt-pinned-right ${isFirstPinnedRight?.('__rdt_actions') ? 'rdt-pinned-first-right' : ''}` : ''
          }`}
          style={{
            width: 64,
            minWidth: 64,
            textAlign: 'center',
            padding: '6px 8px',
            ...(pinActions ? { right: 0 } : {}),
          }}
        >
          <DataTableActions
            ref={actionsRef}
            actions={actions}
            row={row}
            rowIndex={rowIndex}
            rowRef={rowRef}
          />
        </td>
      )}
    </tr>
  );
};
