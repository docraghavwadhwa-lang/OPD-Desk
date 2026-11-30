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
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
            4
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Pertinent Positive (+) & Negative (-) Clinical History
            </h2>
            <p className="text-[11px] text-slate-500">
              Click Yes (+) for pertinent positives and No (-) for pertinent negatives to document rule-outs clearly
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
                    ? 'bg-rose-50/70 border-rose-200 text-rose-900'
                    : currentStatus === 'no'
                    ? 'bg-sky-50/70 border-sky-200 text-sky-900'
                    : 'bg-slate-50/60 border-slate-200 text-slate-700'
                }`}
              >
                <span className="text-xs font-medium leading-snug flex-1">
                  {item}
                </span>

                <div className="flex items-center gap-1 shrink-0">
                  {/* Yes (+) Toggle */}
                  <button
                    type="button"
                    onClick={() => onTogglePertinent(item, currentStatus === 'yes' ? 'unspecified' : 'yes')}
                    className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${
                      currentStatus === 'yes'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-white text-slate-600 hover:bg-rose-100 border border-slate-200'
                    }`}
                  >
                    + Yes
                  </button>

                  {/* No (-) Toggle */}
                  <button
                    type="button"
                    onClick={() => onTogglePertinent(item, currentStatus === 'no' ? 'unspecified' : 'no')}
                    className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${
                      currentStatus === 'no'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'bg-white text-slate-600 hover:bg-sky-100 border border-slate-200'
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
          className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-sky-500 bg-white"
        />
        <button
          type="submit"
          className="px-3 py-1.5 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg flex items-center gap-1 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Custom</span>
        </button>
      </form>
    </div>
  );
};
