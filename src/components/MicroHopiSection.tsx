import React, { useState } from 'react';
import { Clock, TrendingUp, AlertTriangle, ShieldCheck, Edit3 } from 'lucide-react';
import { ChiefComplaintItem, MicroHopi } from '../types/clinical';
import { COMMON_COMPLAINTS } from '../data/clinicalPresets';

interface MicroHopiSectionProps {
  selectedComplaints: ChiefComplaintItem[];
  microHopiState: Record<string, MicroHopi>;
  onChangeHopi: (complaintName: string, field: keyof MicroHopi, value: string) => void;
}

const DURATION_PRESETS = [
  '1 day',
  '2 days',
  '3 days',
  '5 days',
  '7 days',
  '10 days',
  '2 weeks',
  '1 month',
];

const ONSET_PRESETS = [
  'Sudden',
  'Acute',
  'Subacute',
  'Gradual / Insidious',
  'Intermittent / Episodic',
  'Progressive',
  'Others, please specify',
];

export const MicroHopiSection: React.FC<MicroHopiSectionProps> = ({
  selectedComplaints,
  microHopiState,
  onChangeHopi,
}) => {
  const [customOnsetMap, setCustomOnsetMap] = useState<Record<string, string>>({});

  if (selectedComplaints.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-card shadow-card border border-slate-200/80 p-4 sm:p-5 space-y-4 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#eef2ff] text-[#3730a3] flex items-center justify-center font-bold text-xs border border-[#e0e7ff]">
            3
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Concise Micro-HOPI (History of Present Illness)
            </h2>
            <p className="text-[11px] text-slate-500">
              Structured qualifiers per symptom (Duration, Onset / Course, Aggravating, Relieving) with clean non-colliding layout
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {selectedComplaints.map((complaint) => {
          const hopi = microHopiState[complaint.name] || {
            complaintName: complaint.name,
            duration: '',
            onsetCourse: '',
            aggravating: '',
            relieving: '',
            others: '',
          };

          const preset = COMMON_COMPLAINTS.find(
            (c) => c.name.toLowerCase() === complaint.name.toLowerCase()
          );

          const isCustomOnset = ONSET_PRESETS.includes(hopi.onsetCourse)
            ? hopi.onsetCourse === 'Others, please specify'
            : hopi.onsetCourse !== '' && !ONSET_PRESETS.slice(0, 6).includes(hopi.onsetCourse);

          const handleOnsetSelect = (val: string) => {
            if (val === 'Others, please specify') {
              onChangeHopi(complaint.name, 'onsetCourse', customOnsetMap[complaint.name] || '');
            } else {
              onChangeHopi(complaint.name, 'onsetCourse', val);
            }
          };

          const handleCustomOnsetChange = (val: string) => {
            setCustomOnsetMap((prev) => ({ ...prev, [complaint.name]: val }));
            onChangeHopi(complaint.name, 'onsetCourse', val);
          };

          const currentOnsetSelectValue = ONSET_PRESETS.slice(0, 6).includes(hopi.onsetCourse)
            ? hopi.onsetCourse
            : hopi.onsetCourse
            ? 'Others, please specify'
            : '';

          return (
            <div
              key={complaint.name}
              className="p-4 rounded-xl border border-[#e0e7ff] bg-[#eef2ff]/30 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                <span className="text-xs font-bold text-[#3730a3] uppercase tracking-wide">
                  Micro-HOPI: {complaint.name}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">Structured Qualifiers</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4 gap-3">
                {/* 1. Duration / Since */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#818cf8]" /> Duration / Since
                  </label>
                  <input
                    type="text"
                    value={hopi.duration}
                    onChange={(e) => onChangeHopi(complaint.name, 'duration', e.target.value)}
                    placeholder="e.g. 3 days"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-[#818cf8] bg-white"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {DURATION_PRESETS.map((dur) => (
                      <button
                        key={dur}
                        type="button"
                        onClick={() => onChangeHopi(complaint.name, 'duration', dur)}
                        className={`text-[10px] px-1.5 py-0.5 rounded transition-colors ${
                          hopi.duration === dur
                            ? 'bg-[#3730a3] text-white font-semibold'
                            : 'bg-slate-100 hover:bg-[#e0e7ff] text-slate-700'
                        }`}
                      >
                        {dur}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Onset / Course Dropdown Select */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3 text-[#818cf8]" /> Onset / Course
                  </label>
                  <select
                    value={currentOnsetSelectValue}
                    onChange={(e) => handleOnsetSelect(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-[#818cf8] bg-white text-slate-800"
                  >
                    <option value="">Select Onset / Course</option>
                    {ONSET_PRESETS.map((onset) => (
                      <option key={onset} value={onset}>
                        {onset}
                      </option>
                    ))}
                  </select>

                  {/* If "Others, please specify" or custom value, show input */}
                  {(isCustomOnset || currentOnsetSelectValue === 'Others, please specify') && (
                    <input
                      type="text"
                      value={hopi.onsetCourse}
                      onChange={(e) => handleCustomOnsetChange(e.target.value)}
                      placeholder="Specify custom onset / course..."
                      className="w-full mt-1.5 px-2.5 py-1 text-xs border border-[#818cf8] rounded-lg focus:ring-1 focus:ring-[#818cf8] bg-white"
                      autoFocus
                    />
                  )}
                </div>

                {/* 3. Aggravating Factors */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-slate-500" /> Aggravating Factors
                  </label>
                  <input
                    type="text"
                    value={hopi.aggravating}
                    onChange={(e) => onChangeHopi(complaint.name, 'aggravating', e.target.value)}
                    placeholder="e.g. Exertion, food, night"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-[#818cf8] bg-white"
                  />
                  {preset?.hopiDefaults?.aggravatingSuggestions && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {preset.hopiDefaults.aggravatingSuggestions.map((sugg) => (
                        <button
                          key={sugg}
                          type="button"
                          onClick={() => onChangeHopi(complaint.name, 'aggravating', sugg)}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 hover:bg-[#e0e7ff] text-slate-700 transition-colors"
                        >
                          {sugg}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 4. Relieving Factors */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-slate-500" /> Relieving Factors
                  </label>
                  <input
                    type="text"
                    value={hopi.relieving}
                    onChange={(e) => onChangeHopi(complaint.name, 'relieving', e.target.value)}
                    placeholder="e.g. Rest, medication, fluids"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-[#818cf8] bg-white"
                  />
                  {preset?.hopiDefaults?.relievingSuggestions && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {preset.hopiDefaults.relievingSuggestions.map((sugg) => (
                        <button
                          key={sugg}
                          type="button"
                          onClick={() => onChangeHopi(complaint.name, 'relieving', sugg)}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 hover:bg-[#e0e7ff] text-slate-700 transition-colors"
                        >
                          {sugg}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* HOPI Others, Please Specify */}
              <div className="pt-1 flex items-center gap-2">
                <Edit3 className="w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  value={hopi.others}
                  onChange={(e) => onChangeHopi(complaint.name, 'others', e.target.value)}
                  placeholder={`Others, please specify additional HOPI note for ${complaint.name}...`}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-[#818cf8] bg-white placeholder:text-slate-400"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
