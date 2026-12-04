import React, { useState } from 'react';
import { HelpCircle, Plus } from 'lucide-react';
import { ChiefComplaintItem } from '../types/clinical';
import { COMMON_COMPLAINTS } from '../data/clinicalPresets';

interface PertinentHistorySectionProps {
  selectedComplaints: ChiefComplaintItem[];
  pertinentState: Record<string, 'yes' | 'no' | 'unspecified'>;
  customPertinentItems: string[];
  onTogglePertinent: (itemLabel: string, status: 'yes' | 'no' | 'unspecified') => void;
  onAddCustomItem: (label: string) => void;
}

export const PertinentHistorySection: React.FC<PertinentHistorySectionProps> = ({
  selectedComplaints,
  pertinentState,
  customPertinentItems,
  onTogglePertinent,
  onAddCustomItem,
}) => {
  const [customInput, setCustomInput] = useState('');

  // Auto-collect pertinent history items suggested by selected complaints
  const suggestedItems = Array.from(
    new Set(
      COMMON_COMPLAINTS.filter((c) =>
        selectedComplaints.some((sc) => sc.name.toLowerCase() === c.name.toLowerCase())
      ).flatMap((c) => c.suggestedPertinent)
    )
  );

  const allItems = Array.from(new Set([...suggestedItems, ...customPertinentItems]));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    onAddCustomItem(customInput.trim());
    setCustomInput('');
  };

  return (
    <div className="bg-white rounded-card shadow-card border border-slate-200/80 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#eef2ff] text-[#3730a3] flex items-center justify-center font-bold border border-[#e0e7ff]">
            4
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Pertinent Clinical History
            </h2>
            <p className="text-[11px] text-slate-500">
              Select Yes to document "History of..." or No to document "No history of..." for rule-outs
            </p>
          </div>
        </div>
      </div>

      {allItems.length === 0 ? (
        <div className="p-4 bg-slate-50 rounded-xl text-center text-xs text-slate-500">
          Select chief complaints above to populate tailored pertinent questions, or add custom ones below.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {allItems.map((item) => {
            const currentStatus = pertinentState[item] || 'unspecified';

            return (
              <div
                key={item}
                className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-all ${
                  currentStatus === 'yes'
                    ? 'bg-[#eef2ff] border-[#818cf8]/60 text-[#3730a3]'
                    : currentStatus === 'no'
                    ? 'bg-slate-100/80 border-slate-300 text-slate-700'
                    : 'bg-slate-50/60 border-slate-200 text-slate-700'
                }`}
              >
                <span className="text-xs font-medium leading-snug flex-1">
                  {item}
                </span>

                <div className="flex items-center gap-1 shrink-0">
                  {/* Yes (+) Toggle -> Deep Slate-Teal */}
                  <button
                    type="button"
                    onClick={() => onTogglePertinent(item, currentStatus === 'yes' ? 'unspecified' : 'yes')}
                    className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${
                      currentStatus === 'yes'
                        ? 'bg-[#3730a3] text-white shadow-xs'
                        : 'bg-white text-slate-600 hover:bg-[#eef2ff] border border-slate-200'
                    }`}
                  >
                    + Yes
                  </button>

                  {/* No (-) Toggle -> Slate-600 */}
                  <button
                    type="button"
                    onClick={() => onTogglePertinent(item, currentStatus === 'no' ? 'unspecified' : 'no')}
                    className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${
                      currentStatus === 'no'
                        ? 'bg-slate-600 text-white shadow-xs'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    - No
                  </button>

                  {/* Clear / Unspecified */}
                  {currentStatus !== 'unspecified' && (
                    <button
                      type="button"
                      onClick={() => onTogglePertinent(item, 'unspecified')}
                      className="text-slate-400 hover:text-slate-600 text-xs px-1"
                      title="Reset toggle"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Others, Please Specify for Pertinent History */}
      <form onSubmit={handleAdd} className="pt-2 flex items-center gap-2 border-t border-slate-100">
        <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
        <input
          type="text"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          placeholder="Others, please specify custom pertinent history item..."
          className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#3730a3] bg-white"
        />
        <button
          type="submit"
          className="px-3 py-1.5 text-xs font-bold text-white bg-[#3730a3] hover:bg-[#312e81] rounded-lg flex items-center gap-1 transition-colors shadow-xs"
        >
          <Plus className="w-3.5 h-3.5 text-[#818cf8]" />
          <span>Add Custom</span>
        </button>
      </form>
    </div>
  );
};
