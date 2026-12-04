import React, { useState } from 'react';
import { Activity, Plus, Check, Sparkles } from 'lucide-react';
import { ChiefComplaintItem } from '../types/clinical';
import { COMMON_COMPLAINTS } from '../data/clinicalPresets';

interface SymptomsSectionProps {
  selectedComplaints: ChiefComplaintItem[];
  onToggleComplaint: (complaintName: string) => void;
  onAddCustomComplaint: (name: string) => void;
  onRemoveComplaint: (complaintName: string) => void;
}

export const SymptomsSection: React.FC<SymptomsSectionProps> = ({
  selectedComplaints,
  onToggleComplaint,
  onAddCustomComplaint,
  onRemoveComplaint,
}) => {
  const [customInput, setCustomInput] = useState('');

  const isSelected = (name: string) => selectedComplaints.some((c) => c.name.toLowerCase() === name.toLowerCase());

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    onAddCustomComplaint(customInput.trim());
    setCustomInput('');
  };

  // Derive dynamic smart suggestions from selected complaints
  const selectedPresets = COMMON_COMPLAINTS.filter((preset) =>
    selectedComplaints.some((c) => c.name.toLowerCase() === preset.name.toLowerCase())
  );

  const dynamicSuggestions = Array.from(
    new Set(selectedPresets.flatMap((p) => p.associatedSymptoms))
  ).filter((sugg) => !isSelected(sugg));

  return (
    <div className="bg-white rounded-card shadow-card border border-slate-200/80 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#eef2ff] text-[#3730a3] flex items-center justify-center font-bold border border-[#e0e7ff]">
            2
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Chief Complaints & Dynamic Clinical Triggers
            </h2>
            <p className="text-[11px] text-slate-500">
              Select primary complaints to auto-trigger smart associated symptoms, micro-HOPI, and pertinent history
            </p>
          </div>
        </div>

        {selectedComplaints.length > 0 && (
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#eef2ff] text-[#3730a3] border border-[#e0e7ff]">
            {selectedComplaints.length} selected
          </span>
        )}
      </div>

      {/* Preset Chief Complaints Grid */}
      <div className="flex flex-wrap gap-1.5">
        {COMMON_COMPLAINTS.map((item) => {
          const active = isSelected(item.name);
          return (
            <button
              key={item.name}
              type="button"
              onClick={() => onToggleComplaint(item.name)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                active
                  ? 'bg-[#3730a3] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {active && <Check className="w-3.5 h-3.5 text-[#818cf8]" />}
              <span>{item.name}</span>
            </button>
          );
        })}
      </div>

      {/* Dynamic Associated Suggestions Triggered by Selection */}
      {dynamicSuggestions.length > 0 && (
        <div className="pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#3730a3] mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#818cf8]" />
            <span>Associated Clinical Red Flags & Related Symptoms:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {dynamicSuggestions.map((sugg) => (
              <button
                key={sugg}
                type="button"
                onClick={() => onToggleComplaint(sugg)}
                className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[#eef2ff] hover:bg-[#e0e7ff] text-[#3730a3] border border-[#e0e7ff] transition-colors flex items-center gap-1"
              >
                <Plus className="w-3 h-3 text-[#818cf8]" />
                <span>{sugg}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Custom Symptom Input */}
      <form onSubmit={handleAddCustom} className="pt-2 flex items-center gap-2 border-t border-slate-100">
        <Activity className="w-3.5 h-3.5 text-slate-400" />
        <input
          type="text"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          placeholder="Type any other chief complaint and press Enter..."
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
