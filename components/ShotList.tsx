import React, { useState } from 'react';
import { AnalyzedShot } from '../types';
import { ListBulletIcon, DownloadIcon } from './icons';

interface ShotListProps {
  shots: AnalyzedShot[];
  setShots: (shots: AnalyzedShot[]) => void;
}

export const ShotList: React.FC<ShotListProps> = ({ shots, setShots }) => {
  const [editingCell, setEditingCell] = useState<{
    rowIndex: number;
    key: keyof AnalyzedShot;
  } | null>(null);
  const [editValue, setEditValue] = useState<string>('');

  const handleCellClick = (
    rowIndex: number,
    key: keyof AnalyzedShot,
    value: string | number | undefined
  ) => {
    if (key === 'description' || key === 'shotType' || key === 'duration') {
      setEditingCell({ rowIndex, key });
      setEditValue(String(value || ''));
    }
  };

  const handleEditBlur = () => {
    if (editingCell) {
      const updatedShots = shots.map((shot, index) => {
        if (index === editingCell.rowIndex) {
          const key = editingCell.key;
          const updatedShot = { ...shot };
          if (key === 'duration') {
            const numValue = parseInt(editValue, 10);
            updatedShot.duration = isNaN(numValue) ? undefined : numValue;
          } else if (key === 'shotType' || key === 'description') {
            updatedShot[key] = editValue;
          }
          return updatedShot;
        }
        return shot;
      });
      setShots(updatedShots);
      setEditingCell(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleEditBlur();
    }
  };

  const exportToCSV = () => {
    if (shots.length === 0) return;

    const headers = ['Scene', 'Shot', 'Shot Type', 'Duration (s)', 'Description', 'Dialogue'];
    const rows = shots.map((s) =>
      [
        s.scene,
        s.shot,
        s.shotType,
        s.duration || 0,
        `"${s.description.replace(/"/g, '""')}"`,
        `"${(s.dialogue || '').replace(/"/g, '""')}"`,
      ].join(',')
    );

    const csvContent = 'data:text/csv;charset=utf-8,' + headers.join(',') + '\n' + rows.join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'shot_list.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const [page, setPage] = useState(0);
  const ROWS_PER_PAGE = 5;
  const totalPages = Math.max(1, Math.ceil(shots.length / ROWS_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleShots = shots.slice(safePage * ROWS_PER_PAGE, safePage * ROWS_PER_PAGE + ROWS_PER_PAGE);

  if (shots.length === 0) {
    return (
      <div className="h-full min-h-0 flex flex-col items-center justify-center bg-[#090D16] rounded-xl border border-dashed border-[#1E293B] p-6 text-center">
        <ListBulletIcon className="w-12 h-12 text-[#64748B] mb-3" />
        <h3 className="text-xl font-bold text-white mb-1.5">No Shot List Available</h3>
        <p className="text-xs sm:text-sm text-[#94A3B8] max-w-md">
          Generate a storyboard in the Lightbox tab first to inspect and edit the detailed shot
          table.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 bg-[#090D16] border border-[#1E293B] p-4 rounded-xl flex flex-col gap-3 overflow-hidden">
      <div className="flex flex-wrap justify-between items-center gap-3 shrink-0">
        <div>
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#2DD4BF]">
            Inline Editable Schedule
          </span>
          <h2 className="text-xl font-bold text-white">Production Shot List</h2>
        </div>
        <div className="flex items-center gap-2">
          {totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                data-guide="Show the previous page of shots in the production schedule."
                className="px-2.5 py-1.5 rounded-lg bg-[#131B2E] border border-[#1E293B] text-xs font-bold text-[#CBD5E1] disabled:opacity-40 hover:enabled:border-[#2DD4BF]"
              >
                &lt; Prev
              </button>
              <span className="text-xs font-mono text-[#94A3B8]">
                {safePage + 1} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                data-guide="Show the next page of shots in the production schedule."
                className="px-2.5 py-1.5 rounded-lg bg-[#131B2E] border border-[#1E293B] text-xs font-bold text-[#CBD5E1] disabled:opacity-40 hover:enabled:border-[#2DD4BF]"
              >
                Next &gt;
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={exportToCSV}
            data-guide="Download your current production shot list as a CSV spreadsheet."
            className="flex items-center gap-2 px-3.5 py-2 bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#05070B] font-extrabold text-xs sm:text-sm rounded-lg transition-colors"
          >
            <DownloadIcon className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-hidden rounded-lg border border-[#1E293B]">
        <table className="w-full text-xs sm:text-sm text-left text-[#CBD5E1] table-fixed">
          <thead className="text-[11px] font-mono text-[#94A3B8] uppercase bg-[#131B2E] border-b border-[#1E293B]">
            <tr>
              <th scope="col" className="px-3 py-2.5 w-14">
                Scene
              </th>
              <th scope="col" className="px-3 py-2.5 w-14">
                Shot
              </th>
              <th scope="col" className="px-3 py-2.5 w-36">
                Shot Type
              </th>
              <th scope="col" className="px-3 py-2.5 w-24">
                Dur (s)
              </th>
              <th scope="col" className="px-3 py-2.5">
                Description
              </th>
              <th scope="col" className="px-3 py-2.5">
                VO / Dialogue
              </th>
            </tr>
          </thead>
          <tbody>
            {visibleShots.map((shot, localIdx) => {
              const index = safePage * ROWS_PER_PAGE + localIdx;
              return (
              <tr
                key={`${shot.scene}-${shot.shot}-${index}`}
                className="bg-[#05070B]/70 border-b border-[#1E293B] hover:bg-[#131B2E]/60"
              >
                <td className="px-3 py-2.5 font-semibold text-[#2DD4BF]">{shot.scene}</td>
                <td className="px-3 py-2.5 font-semibold text-white">{shot.shot}</td>
                <td
                  className="px-3 py-2.5 cursor-pointer text-[#2DD4BF] font-semibold truncate"
                  data-guide="Click to edit this shot's camera framing type inline."
                  onClick={() => handleCellClick(index, 'shotType', shot.shotType)}
                >
                  {editingCell?.rowIndex === index && editingCell.key === 'shotType' ? (
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={handleEditBlur}
                      onKeyDown={handleKeyDown}
                      className="bg-[#05070B] border border-[#2DD4BF] rounded px-2 py-1 w-full text-white"
                      autoFocus
                    />
                  ) : (
                    shot.shotType
                  )}
                </td>
                <td
                  className="px-3 py-2.5 cursor-pointer font-mono"
                  data-guide="Click to edit this shot's duration in seconds."
                  onClick={() => handleCellClick(index, 'duration', shot.duration)}
                >
                  {editingCell?.rowIndex === index && editingCell.key === 'duration' ? (
                    <input
                      type="number"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={handleEditBlur}
                      onKeyDown={handleKeyDown}
                      className="bg-[#05070B] border border-[#2DD4BF] rounded px-2 py-1 w-full text-white"
                      autoFocus
                    />
                  ) : (
                    `${shot.duration ?? 5}s`
                  )}
                </td>
                <td
                  className="px-3 py-2.5 cursor-pointer truncate"
                  data-guide="Click to edit this shot's visual action description."
                  onClick={() => handleCellClick(index, 'description', shot.description)}
                >
                  {editingCell?.rowIndex === index && editingCell.key === 'description' ? (
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={handleEditBlur}
                      onKeyDown={handleKeyDown}
                      className="bg-[#05070B] border border-[#2DD4BF] rounded px-2 py-1 w-full text-white"
                      autoFocus
                    />
                  ) : (
                    shot.description
                  )}
                </td>
                <td className="px-3 py-2.5 text-[#94A3B8] italic truncate">{shot.dialogue || 'Silent beat'}</td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
