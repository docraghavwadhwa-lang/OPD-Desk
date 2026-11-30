import React, { useState } from 'react';
import { FlaskConical, Search, Check, Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react';
import { LabOrderItem, LabDepartment } from '../types/labs';
import { LAB_CATALOGUE } from '../data/labCatalogue';

interface LabOrdersSectionProps {
  labOrders: LabOrderItem[];
  onAddLabOrder: (order: LabOrderItem) => void;
  onRemoveLabOrder: (id: string) => void;
  onToggleLabTest: (department: LabDepartment, category: string, testName: string) => void;
}

export const LabOrdersSection: React.FC<LabOrdersSectionProps> = ({
  labOrders,
  onAddLabOrder,
  onRemoveLabOrder,
  onToggleLabTest,
}) => {
  const [activeDepartment, setActiveDepartment] = useState<LabDepartment>('Biochemistry');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    'Blood Glucose': true,
    'Renal Function Test (Routine)': true,
    'Haematology': true,
    'Serology & Rapid Immunoassays': true,
  });

  // Custom order inputs
  const [customTestName, setCustomTestName] = useState('');
  const [customDept, setCustomDept] = useState<LabDepartment>('Biochemistry');

  const isTestSelected = (testName: string) =>
    labOrders.some((order) => order.testName.toLowerCase() === testName.toLowerCase());

  const toggleCategory = (catName: string) => {
    setExpandedCategories((prev) => ({ ...prev, [catName]: !prev[catName] }));
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTestName.trim()) return;
    onAddLabOrder({
      id: `lab_${Date.now()}`,
      department: customDept,
      category: 'Others (Custom)',
      testName: customTestName.trim(),
    });
    setCustomTestName('');
  };

  const currentDeptData = LAB_CATALOGUE.find((d) => d.department === activeDepartment);

  // Filtered categories & tests based on search
  const filteredCategories = currentDeptData?.categories.map((cat) => {
    const matchingTests = cat.tests.filter((t) =>
      t.toLowerCase().includes(searchTerm.toLowerCase().trim())
    );
    return {
      ...cat,
      matchingTests,
    };
  }).filter((cat) => cat.matchingTests.length > 0 || cat.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
            7
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Laboratory Orders Catalogue (3 Departments)
            </h2>
            <p className="text-[11px] text-slate-500">
              Classified under Biochemistry, Pathology & Microbiology with instant search & custom lab requisitions
            </p>
          </div>
        </div>

        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800">
          {labOrders.length} tests ordered
        </span>
      </div>

      {/* Department Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        {(['Biochemistry', 'Pathology', 'Microbiology'] as LabDepartment[]).map((dept) => {
          const count = labOrders.filter((o) => o.department === dept).length;
          return (
            <button
              key={dept}
              type="button"
              onClick={() => setActiveDepartment(dept)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                activeDepartment === dept
                  ? 'bg-sky-600 text-white shadow-sm shadow-sky-600/20'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>{dept}</span>
              {count > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    activeDepartment === dept ? 'bg-white text-sky-800' : 'bg-sky-200 text-sky-900 font-bold'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={`Search ${activeDepartment} tests (e.g. CBC, LFT, Creatinine, Culture, TSH)...`}
          className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 bg-white"
        />
      </div>

      {/* Categories & Test Grid */}
      <div className="space-y-3 max-h-80 overflow-y-auto pr-1 border border-slate-100 rounded-xl p-2 bg-slate-50/40">
        {filteredCategories?.map((cat) => {
          const isExpanded = expandedCategories[cat.name] || searchTerm.length > 0;
          const selectedInCat = cat.tests.filter((t) => isTestSelected(t)).length;

          return (
            <div key={cat.name} className="border border-slate-200 rounded-xl bg-white overflow-hidden shadow-2xs">
              <button
                type="button"
                onClick={() => toggleCategory(cat.name)}
                className="w-full px-3 py-2 bg-slate-50 hover:bg-slate-100/80 text-left flex items-center justify-between text-xs font-bold text-slate-800 transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                  {cat.name}
                </span>
                {selectedInCat > 0 && (
                  <span className="text-[10px] bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full font-bold">
                    {selectedInCat} ordered
                  </span>
                )}
              </button>

              {isExpanded && (
                <div className="p-3 flex flex-wrap gap-1.5 animate-fade-in">
                  {(searchTerm ? cat.matchingTests : cat.tests).map((test) => {
                    const active = isTestSelected(test);
                    return (
                      <button
                        key={test}
                        type="button"
                        onClick={() => onToggleLabTest(activeDepartment, cat.name, test)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all flex items-center gap-1 ${
                          active
                            ? 'bg-sky-600 text-white shadow-2xs'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        {test}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Others, Please Specify for Lab Orders (Mandatory Everywhere) */}
      <form onSubmit={handleAddCustom} className="pt-2 flex items-center gap-2">
        <select
          value={customDept}
          onChange={(e) => setCustomDept(e.target.value as LabDepartment)}
          className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-medium"
        >
          <option value="Biochemistry">Biochemistry</option>
          <option value="Pathology">Pathology</option>
          <option value="Microbiology">Microbiology</option>
        </select>
        <input
          type="text"
          value={customTestName}
          onChange={(e) => setCustomTestName(e.target.value)}
          placeholder="Others, please specify custom lab test name..."
          className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-sky-500 bg-white"
        />
        <button
          type="submit"
          className="px-3 py-1.5 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg flex items-center gap-1 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Other</span>
        </button>
      </form>

      {/* Selected Lab Orders Summary */}
      {labOrders.length > 0 && (
        <div className="p-3 bg-sky-50/50 border border-sky-200 rounded-xl space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-sky-900">
            <span>Selected Lab Requisitions ({labOrders.length}):</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {labOrders.map((order) => (
              <span
                key={order.id}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white text-slate-800 text-xs font-medium border border-sky-200 shadow-2xs"
              >
                <b className="text-sky-700">[{order.department.substring(0, 4)}]</b>
                {order.testName}
                <button
                  type="button"
                  onClick={() => onRemoveLabOrder(order.id)}
                  className="text-slate-400 hover:text-rose-600 ml-1"
                  title="Remove test"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
