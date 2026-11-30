import React from 'react';
import { Clock, TrendingUp, AlertTriangle, ShieldCheck, Edit3 } from 'lucide-react';
import { ChiefComplaintItem, MicroHopi } from '../types/clinical';
import { COMMON_COMPLAINTS } from '../data/clinicalPresets';

interface MicroHopiSectionProps {
  selectedComplaints: ChiefComplaintItem[];
  microHopiState: Record<string, MicroHopi>;
  onChangeHopi: (complaintName: string, field: keyof MicroHopi, value: string) => void;
}

export const MicroHopiSection: React.FC<MicroHopiSectionProps> = ({
  selectedComplaints,
  microHopiState,
  onChangeHopi,
}) => {
  if (selectedComplaints.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 space-y-4 animate-fade-in">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
            3
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Concise Micro-HOPI (History of Present Illness)
            </h2>
            <p className="text-[11px] text-slate-500">
              Compact qualifiers per complaint (Duration, Onset, Aggravating, Relieving) compiled without long narrative prose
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

          return (
            <div
              key={complaint.name}
              className="p-4 rounded-xl border border-sky-100 bg-slate-50/50 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                <span className="text-xs font-bold text-sky-800 uppercase tracking-wide">
                  Micro-HOPI for: {complaint.name}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">Structured Compact Qualifiers</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {/* 1. Duration / Since */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-sky-600" /> Duration / Since
                  </label>
                  <input
                    type="text"
                    value={hopi.duration}
                    onChange={(e) => onChangeHopi(complaint.name, 'duration', e.target.value)}
                    placeholder="e.g. 3 days / 1 week"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-sky-500 bg-white"
                  />
                  {preset?.hopiDefaults?.durationSuggestions && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {preset.hopiDefaults.durationSuggestions.map((sugg) => (
                        <button
                          key={sugg}
                          type="button"
                          onClick={() => onChangeHopi(complaint.name, 'duration', sugg)}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200/70 hover:bg-sky-100 text-slate-700 transition-colors"
                        >
                          {sugg}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. Onset / Course */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3 text-sky-600" /> Onset / Course
                  </label>
                  <input
                    type="text"
                    value={hopi.onsetCourse}
                    onChange={(e) => onChangeHopi(complaint.name, 'onsetCourse', e.target.value)}
                    placeholder="e.g. Acute, gradual, episodic"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-sky-500 bg-white"
                  />
                  {preset?.hopiDefaults?.onsetSuggestions && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {preset.hopiDefaults.onsetSuggestions.slice(0, 2).map((sugg) => (
                        <button
                          key={sugg}
                          type="button"
                          onClick={() => onChangeHopi(complaint.name, 'onsetCourse', sugg)}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200/70 hover:bg-sky-100 text-slate-700 transition-colors truncate max-w-full"
                          title={sugg}
                        >
                          {sugg}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. Aggravating Factors */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-amber-600" /> Aggravating Factors
                  </label>
                  <input
                    type="text"
                    value={hopi.aggravating}
                    onChange={(e) => onChangeHopi(complaint.name, 'aggravating', e.target.value)}
                    placeholder="e.g. Movement, food, night"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-sky-500 bg-white"
                  />
                  {preset?.hopiDefaults?.aggravatingSuggestions && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {preset.hopiDefaults.aggravatingSuggestions.map((sugg) => (
                        <button
                          key={sugg}
                          type="button"
                          onClick={() => onChangeHopi(complaint.name, 'aggravating', sugg)}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200/70 hover:bg-sky-100 text-slate-700 transition-colors"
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
                    <ShieldCheck className="w-3 h-3 text-emerald-600" /> Relieving Factors
                  </label>
                  <input
                    type="text"
                    value={hopi.relieving}
                    onChange={(e) => onChangeHopi(complaint.name, 'relieving', e.target.value)}
                    placeholder="e.g. Rest, paracetamol, fluids"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-sky-500 bg-white"
                  />
                  {preset?.hopiDefaults?.relievingSuggestions && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {preset.hopiDefaults.relievingSuggestions.map((sugg) => (
                        <button
                          key={sugg}
                          type="button"
                          onClick={() => onChangeHopi(complaint.name, 'relieving', sugg)}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200/70 hover:bg-sky-100 text-slate-700 transition-colors"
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
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-sky-500 bg-white placeholder:text-slate-400"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
