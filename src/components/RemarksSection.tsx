import React from 'react';
import { FileEdit, MoveUp, MoveDown, Tag, Compass } from 'lucide-react';
import { DoctorRemarks, RemarksPlacement } from '../types/clinical';

interface RemarksSectionProps {
  remarks?: DoctorRemarks;
  onChangeRemarks: (remarks: DoctorRemarks) => void;
}

const PLACEMENT_OPTIONS: { id: RemarksPlacement; label: string; order: number }[] = [
  { id: 'after_complaints', label: '1. After Chief Complaints', order: 1 },
  { id: 'after_history', label: '2. After Pertinent & Medical History', order: 2 },
  { id: 'after_vitals', label: '3. After Vitals & Physical Examination', order: 3 },
  { id: 'after_diagnosis', label: '4. After Working Diagnosis', order: 4 },
  { id: 'after_medications', label: '5. After Prescription Medications', order: 5 },
  { id: 'after_labs', label: '6. After Ordered Investigations', order: 6 },
  { id: 'after_advice', label: '7. After Advice / End of Sheet', order: 7 },
];

export const RemarksSection: React.FC<RemarksSectionProps> = ({
  remarks = {
    title: "Doctor's Remarks",
    content: '',
    placement: 'after_diagnosis',
  },
  onChangeRemarks,
}) => {
  const currentPlacement = remarks.placement || 'after_diagnosis';
  const currentOption = PLACEMENT_OPTIONS.find((p) => p.id === currentPlacement) || PLACEMENT_OPTIONS[3];

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChangeRemarks({
      ...remarks,
      title: e.target.value,
    });
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChangeRemarks({
      ...remarks,
      content: e.target.value,
    });
  };

  const handlePlacementChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onChangeRemarks({
      ...remarks,
      placement: e.target.value as RemarksPlacement,
    });
  };

  const moveUp = () => {
    const currentIndex = PLACEMENT_OPTIONS.findIndex((p) => p.id === currentPlacement);
    if (currentIndex > 0) {
      onChangeRemarks({
        ...remarks,
        placement: PLACEMENT_OPTIONS[currentIndex - 1].id,
      });
    }
  };

  const moveDown = () => {
    const currentIndex = PLACEMENT_OPTIONS.findIndex((p) => p.id === currentPlacement);
    if (currentIndex < PLACEMENT_OPTIONS.length - 1) {
      onChangeRemarks({
        ...remarks,
        placement: PLACEMENT_OPTIONS[currentIndex + 1].id,
      });
    }
  };

  return (
    <div className="bg-white rounded-card shadow-card border border-slate-200/80 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#eef2ff] text-[#3730a3] flex items-center justify-center font-bold text-xs border border-[#e0e7ff]">
            9
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span>Doctor&apos;s Custom Remarks & Placement</span>
            </h2>
            <p className="text-[11px] text-slate-500">
              Add a custom statement / note, position it anywhere on the OPD card, and customize its heading
            </p>
          </div>
        </div>

        {remarks.content.trim() && (
          <span className="text-[10px] font-bold text-[#3730a3] bg-[#eef2ff] border border-[#e0e7ff] px-2.5 py-0.5 rounded-full">
            Active on PDF
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Section Heading Input */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
            <Tag className="w-3 h-3 text-[#818cf8]" />
            <span>Section Heading on PDF</span>
          </label>
          <input
            type="text"
            value={remarks.title || ''}
            onChange={handleTitleChange}
            placeholder="e.g. Doctor's Remarks, Clinical Notes, Operative Notes, Prognosis"
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] font-semibold text-[#3730a3] bg-white"
          />
        </div>

        {/* Position Placement on PDF */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Compass className="w-3 h-3 text-[#818cf8]" />
              <span>Placement on OPD Card / PDF</span>
            </span>
            <span className="text-[10px] text-[#818cf8] font-medium">Reorder</span>
          </label>
          <div className="flex items-center gap-1.5">
            <select
              value={currentPlacement}
              onChange={handlePlacementChange}
              className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] font-medium bg-white text-slate-900"
            >
              {PLACEMENT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={moveUp}
              disabled={currentOption.order === 1}
              className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              title="Move placement higher"
            >
              <MoveUp className="w-3.5 h-3.5 text-slate-700" />
            </button>

            <button
              type="button"
              onClick={moveDown}
              disabled={currentOption.order === PLACEMENT_OPTIONS.length}
              className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              title="Move placement lower"
            >
              <MoveDown className="w-3.5 h-3.5 text-slate-700" />
            </button>
          </div>
        </div>
      </div>

      {/* Remarks Content Textarea */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
          <FileEdit className="w-3 h-3 text-[#818cf8]" />
          <span>Statement / Note Content</span>
        </label>
        <textarea
          rows={3}
          value={remarks.content || ''}
          onChange={handleContentChange}
          placeholder="Write clinical statement, special patient counseling, procedure notes, or instructions to be printed under this section..."
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#818cf8] font-normal leading-relaxed bg-white text-slate-900 placeholder:text-slate-400"
        />
        <div className="flex justify-between items-center mt-1 text-[10px] text-slate-400">
          <span>Leave empty to omit this section from the printed card</span>
          <span>Will render at: <strong className="text-slate-600">{currentOption.label}</strong></span>
        </div>
      </div>
    </div>
  );
};
