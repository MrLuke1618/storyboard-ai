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

  if (shots.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center bg-[#111827] rounded-xl border border-dashed border-[#263248] p-8 text-center min-h-[60vh]">
        <ListBulletIcon className="w-16 h-16 text-slate-500 mb-4" />
        <h3 className="text-2xl font-bold text-slate-50 mb-2">No Shot List Available</h3>
        <p className="text-sm text-slate-400 max-w-md">
          Generate a storyboard in the Lightbox tab first to inspect and edit the detailed shot
          table.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[#111827] border border-[#263248] p-6 rounded-xl shadow-xl">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
            Inline Editable Schedule
          </span>
          <h2 className="text-2xl font-bold text-slate-50">Production Shot List</h2>
        </div>
        <button
          type="button"
          onClick={exportToCSV}
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-[#090D16] font-bold text-sm rounded-lg transition-colors"
        >
          <DownloadIcon className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left text-slate-300">
          <thead className="text-xs text-slate-200 uppercase bg-[#1A2333] border-b border-[#263248]">
            <tr>
              <th scope="col" className="px-4 py-3 w-16">
                Scene
              </th>
              <th scope="col" className="px-4 py-3 w-16">
                Shot
              </th>
              <th scope="col" className="px-4 py-3 w-44">
                Shot Type
              </th>
              <th scope="col" className="px-4 py-3 w-28">
                Duration (s)
              </th>
              <th scope="col" className="px-4 py-3">
                Description
              </th>
              <th scope="col" className="px-4 py-3">
                VO / Dialogue
              </th>
            </tr>
          </thead>
          <tbody>
            {shots.map((shot, index) => (
              <tr
                key={`${shot.scene}-${shot.shot}-${index}`}
                className="bg-[#090D16]/60 border-b border-[#263248] hover:bg-[#1A2333]/60"
              >
                <td className="px-4 py-3 font-semibold text-amber-400">{shot.scene}</td>
                <td className="px-4 py-3 font-semibold text-slate-100">{shot.shot}</td>
                <td
                  className="px-4 py-3 cursor-pointer text-cyan-300 font-semibold"
                  onClick={() => handleCellClick(index, 'shotType', shot.shotType)}
                >
                  {editingCell?.rowIndex === index && editingCell.key === 'shotType' ? (
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={handleEditBlur}
                      onKeyDown={handleKeyDown}
                      className="bg-[#090D16] border border-cyan-400 rounded px-2 py-1 w-full text-slate-100"
                      autoFocus
                    />
                  ) : (
                    shot.shotType
                  )}
                </td>
                <td
                  className="px-4 py-3 cursor-pointer font-mono"
                  onClick={() => handleCellClick(index, 'duration', shot.duration)}
                >
                  {editingCell?.rowIndex === index && editingCell.key === 'duration' ? (
                    <input
                      type="number"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={handleEditBlur}
                      onKeyDown={handleKeyDown}
                      className="bg-[#090D16] border border-cyan-400 rounded px-2 py-1 w-full text-slate-100"
                      autoFocus
                    />
                  ) : (
                    `${shot.duration ?? 5}s`
                  )}
                </td>
                <td
                  className="px-4 py-3 cursor-pointer"
                  onClick={() => handleCellClick(index, 'description', shot.description)}
                >
                  {editingCell?.rowIndex === index && editingCell.key === 'description' ? (
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={handleEditBlur}
                      onKeyDown={handleKeyDown}
                      className="bg-[#090D16] border border-cyan-400 rounded px-2 py-1 w-full text-slate-100"
                      autoFocus
                    />
                  ) : (
                    shot.description
                  )}
                </td>
                <td className="px-4 py-3 text-slate-400 italic">{shot.dialogue || 'Silent beat'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
