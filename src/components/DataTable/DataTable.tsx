import React, { useRef, useEffect, useState } from 'react';
import type { DataTableProps, ViewMode } from '../../types/table.types';
import { useDataTable } from '../../hooks/useDataTable';
import { DataTableToolbar } from './DataTableToolbar';
import { DataTableHeader } from './DataTableHeader';
import { DataTableBody } from './DataTableBody';
import { DataTablePagination } from './DataTablePagination';
import { DataTableGrid } from './DataTableGrid';
import { DataTableExportDrawer } from './DataTableExportDrawer';

export const DataTable = <TData extends Record<string, any>>(props: DataTableProps<TData>): React.ReactNode => {
  const {
    title = 'React Data Table',
    variant = 'default',
    size = 'md',
    layout = 'table',
    stickyHeader = false,
    responsive = true,
    maxHeight,
    className = '',
    style,
    // Header & Footer slots
    headerSlot,
    footerSlot,
    toolbarSlot,
    // Column options
    serialNumber = true,
    serialNumberTitle = '#',
    actions,
    pinActions = false,
    actionColumnTitle = 'Actions',
    actionsPlacement,
    actionsButtonLabel = 'Actions',
    hoverSelect = false,
    searchPlaceholder = 'Search records...',
    // Feedback
    loading = false,
    loadingMessage,
    error = null,
    errorMessage,
    onRetry,
    emptyMessage,
    // Row click & context menu
    onRowClick,
    onRowContextMenu,
    enableContextMenu,
    rowClassName,
    bulkActions,
    showSelectionBar = true,
    // Pagination
    paginationMode,
    showPagination = true,
    showPageSizeSelector = true,
    showPaginationInfo = true,
    onLoadMore,
    hasMore = false,
    isLoadingMore = false,
    // Export Drawer
    enableExportDrawer = true,
    exportDrawerOpen: controlledExportDrawerOpen,
    onExportDrawerOpenChange,
    // View Modes & Grid Layout
    viewMode: controlledViewMode,
    defaultViewMode = 'table',
    onViewModeChange,
    enableViewModeToggle = true,
    renderCard,
    gridColumns,
    cardMinWidth = '280px',
    gridGap = '16px',
    cardClassName,
    cardStyle,
  } = props;

  const containerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const table = useDataTable(props, containerRef);
  const [printDate, setPrintDate] = useState('');

  const [internalExportDrawerOpen, setInternalExportDrawerOpen] = useState(false);
  const isExportDrawerOpen =
    controlledExportDrawerOpen !== undefined ? controlledExportDrawerOpen : internalExportDrawerOpen;
  const setExportDrawerOpen = (open: boolean) => {
    if (controlledExportDrawerOpen === undefined) {
      setInternalExportDrawerOpen(open);
    }
    onExportDrawerOpenChange?.(open);
  };

  const effectivePaginationMode = paginationMode ?? (props.paginate === false ? 'none' : 'pages');

  useEffect(() => {
    if (effectivePaginationMode !== 'infinite' || !hasMore || isLoadingMore || loading || !onLoadMore) {
      return;
    }
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore();
        }
      },
      { rootMargin: '120px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [effectivePaginationMode, hasMore, isLoadingMore, loading, onLoadMore]);

  useEffect(() => {
    setPrintDate(
      new Date().toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    );
  }, []);

  // Sync document.title during native window printing (Ctrl+P / window.print())
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let originalDocTitle = '';

    const handleBeforePrint = () => {
      originalDocTitle = document.title;
      if (title) {
        document.title = title;
      }
    };

    const handleAfterPrint = () => {
      if (originalDocTitle) {
        document.title = originalDocTitle;
      }
    };

    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);

    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [title]);

  // View mode normalization ('grid' / 'card' / 'column' vs 'table' / 'list' / 'row')
  const normalizeMode = (mode?: ViewMode): 'table' | 'grid' => {
    if (mode === 'grid' || mode === 'card' || mode === 'column') {
      return 'grid';
    }
    return 'table';
  };

  const [internalViewMode, setInternalViewMode] = useState<'table' | 'grid'>(
    normalizeMode(controlledViewMode || defaultViewMode)
  );

  const currentViewMode = controlledViewMode
    ? normalizeMode(controlledViewMode)
    : internalViewMode;

  const handleViewModeChange = (mode: 'table' | 'grid') => {
    if (!controlledViewMode) {
      setInternalViewMode(mode);
    }
    onViewModeChange?.(mode);
  };

  const effectiveActionsPlacement =
    actionsPlacement ?? (variant === 'floating-actions' ? 'floating-start' : 'end');

  // Calculate total columns count for colSpan
  const useHoverSelect = hoverSelect && Boolean(props.enableRowSelection) && serialNumber;
  const totalColumnsCount =
    table.dataColumns.length +
    (props.enableRowSelection && !useHoverSelect ? 1 : 0) +
    (serialNumber ? 1 : 0) +
    (actions ? 1 : 0);

  const wrapperStyle: React.CSSProperties = {
    ...(maxHeight ? { maxHeight, overflowY: 'auto' } : {}),
  };

  const containerClasses = [
    'rdt-container',
    `rdt-variant-${variant}`,
    `rdt-size-${size}`,
    `rdt-layout-${layout}`,
    `rdt-view-${currentViewMode}`,
    stickyHeader ? 'rdt-sticky-header' : '',
    responsive ? 'rdt-responsive' : '',
    actions && effectiveActionsPlacement === 'floating-start' ? 'rdt-has-floating-actions' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={containerRef}
      className={containerClasses}
      style={{ maxWidth: '100%', width: '100%', minWidth: 0, boxSizing: 'border-box', ...style }}
    >
      {/* Print Only Header (Visible exclusively during print) */}
      <div className="rdt-print-header rdt-print-only" aria-hidden="true">
        <h1 className="rdt-print-title">{title}</h1>
        <div className="rdt-print-date">{printDate}</div>
      </div>

      {/* 1. Header Slot */}
      {headerSlot && <div className="rdt-header-slot">{headerSlot}</div>}

      {/* 2. Toolbar (also hosts inline selection bulk actions without shifting the table) */}
      {(table.searchable || props.enableExport !== false || props.enableColumnVisibility !== false || props.enablePrint !== false || toolbarSlot || (table.enableRowSelection && showSelectionBar && table.selectedKeys.length > 0)) && (
        <DataTableToolbar
          searchable={table.searchable}
          searchQuery={table.searchQuery}
          onSearchChange={table.setSearchQuery}
          searchPlaceholder={searchPlaceholder}
          isSearching={table.isSearching}
          columns={table.allColumns}
          isColumnVisible={table.isColumnVisible}
          toggleColumnVisibility={table.toggleColumnVisibility}
          enableColumnVisibility={props.enableColumnVisibility}
          enableExport={props.enableExport}
          exportFormats={props.exportFormats}
          enablePrint={props.enablePrint}
          onExportCSV={table.exportToCSV}
          onExportXLSX={table.exportToXLSX}
          onExportPDF={table.exportToPDF}
          onExportJSON={table.exportToJSON}
          onPrint={table.print}
          enableExportDrawer={enableExportDrawer}
          onOpenExportDrawer={() => setExportDrawerOpen(true)}
          viewMode={currentViewMode}
          onViewModeChange={handleViewModeChange}
          enableViewModeToggle={enableViewModeToggle}
          selectedCount={table.enableRowSelection ? table.selectedKeys.length : 0}
          selectedRows={table.selectedRows}
          selectedKeys={table.selectedKeys}
          onClearSelection={table.clearSelection}
          bulkActions={bulkActions}
          showSelectionBar={showSelectionBar}
          toolbarSlot={toolbarSlot}
        />
      )}

      {/* 3. Table or Grid Content */}
      {currentViewMode === 'grid' ? (
        <DataTableGrid
          rows={table.rows}
          columns={table.dataColumns}
          renderCard={renderCard}
          gridColumns={gridColumns}
          cardMinWidth={cardMinWidth}
          gridGap={gridGap}
          cardClassName={cardClassName}
          cardStyle={cardStyle}
          enableRowSelection={table.enableRowSelection}
          isRowSelected={table.isRowSelected}
          onToggleSelectRow={table.toggleRowSelection}
          serialNumber={serialNumber}
          pageIndex={table.pagination.pageIndex}
          pageSize={table.pagination.pageSize}
          actions={actions}
          onRowClick={onRowClick}
          onRowContextMenu={onRowContextMenu}
          enableContextMenu={enableContextMenu}
          loading={loading}
          loadingMessage={loadingMessage}
          error={error}
          errorMessage={errorMessage}
          onRetry={onRetry}
          emptyMessage={emptyMessage}
        />
      ) : (
        <div
          className="rdt-table-wrapper"
          style={{ maxWidth: '100%', width: '100%', minWidth: 0, boxSizing: 'border-box', ...wrapperStyle }}
        >
          <table className="rdt-table">
            <DataTableHeader
              columns={table.dataColumns}
              enableSorting={table.enableSorting}
              getSortDirection={table.getSortDirection}
              toggleSort={table.toggleSort}
              enableRowSelection={table.enableRowSelection}
              hoverSelect={hoverSelect}
              isAllSelected={table.isAllSelected}
              isPartiallySelected={table.isPartiallySelected}
              onToggleSelectAll={table.toggleSelectAll}
              serialNumber={serialNumber}
              serialNumberTitle={serialNumberTitle}
              hasActions={!!actions}
              pinActions={pinActions}
              actionColumnTitle={actionColumnTitle}
              actionsPlacement={effectiveActionsPlacement}
              enableColumnReorder={table.enableColumnReorder}
              dragOverColumnId={table.dragOverColumnId}
              onDragStart={table.handleDragStart}
              onDragOver={table.handleDragOver}
              onDragLeave={table.handleDragLeave}
              onDrop={table.handleDrop}
              onDragEnd={table.handleDragEnd}
              enableColumnPinning={table.enableColumnPinning}
              getPinPosition={table.getPinPosition}
              canPinColumn={table.canPinColumn}
              pinColumn={table.pinColumn}
              getStickyOffset={table.getStickyOffset}
              isLastPinnedLeft={table.isLastPinnedLeft}
              isFirstPinnedRight={table.isFirstPinnedRight}
            />

            <DataTableBody
              rows={table.rows}
              columns={table.dataColumns}
              totalColumnsCount={totalColumnsCount}
              enableRowSelection={table.enableRowSelection}
              hoverSelect={hoverSelect}
              isRowSelected={table.isRowSelected}
              onToggleSelectRow={table.toggleRowSelection}
              serialNumber={serialNumber}
              pageIndex={table.pagination.pageIndex}
              pageSize={table.pagination.pageSize}
              actions={actions}
              pinActions={pinActions}
              actionsPlacement={effectiveActionsPlacement}
              actionsButtonLabel={actionsButtonLabel}
              onRowClick={onRowClick}
              onRowContextMenu={onRowContextMenu}
              enableContextMenu={enableContextMenu}
              rowClassName={rowClassName}
              getPinPosition={table.getPinPosition}
              getStickyOffset={table.getStickyOffset}
              isLastPinnedLeft={table.isLastPinnedLeft}
              isFirstPinnedRight={table.isFirstPinnedRight}
              loading={loading}
              loadingMessage={loadingMessage}
              error={error}
              errorMessage={errorMessage}
              onRetry={onRetry}
              emptyMessage={emptyMessage}
            />
          </table>
        </div>
      )}

      {/* 4. Pagination (only in 'pages' mode when showPagination is true) */}
      {effectivePaginationMode === 'pages' && table.paginate && showPagination && (
        <DataTablePagination
          pageIndex={table.pagination.pageIndex}
          pageSize={table.pagination.pageSize}
          totalRows={table.totalCount}
          totalPages={table.pagination.totalPages}
          pageSizeOptions={table.pageSizeOptions}
          canPreviousPage={table.pagination.canPreviousPage}
          canNextPage={table.pagination.canNextPage}
          onPageChange={table.pagination.setPageIndex}
          onPageSizeChange={table.pagination.setPageSize}
          onPreviousPage={table.pagination.previousPage}
          onNextPage={table.pagination.nextPage}
          showPageSizeSelector={showPageSizeSelector}
          showPaginationInfo={showPaginationInfo}
        />
      )}

      {/* Infinite Scroll Sentinel */}
      {effectivePaginationMode === 'infinite' && (
        <div
          ref={sentinelRef}
          className="rdt-infinite-sentinel rdt-no-print"
          style={{
            padding: isLoadingMore ? '12px 16px' : '1px 0',
            textAlign: 'center',
            fontSize: 'var(--rdt-font-size-xs)',
            color: 'var(--rdt-text-muted)',
          }}
        >
          {isLoadingMore ? 'Loading more rows...' : null}
        </div>
      )}

      {/* 5. Footer Slot */}
      {footerSlot && <div className="rdt-footer-slot">{footerSlot}</div>}

      {/* 6. Right-side Print & Export Setup Drawer */}
      {enableExportDrawer && (
        <DataTableExportDrawer
          open={isExportDrawerOpen}
          onClose={() => setExportDrawerOpen(false)}
          columns={table.allColumns}
          defaultTitle={title}
          defaultTemplateStyle={table.defaultExportTemplateStyle}
          defaultSerialNumber={serialNumber}
          onExport={table.runExport}
        />
      )}
    </div>
  );
};
